import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { messageOf } from '../../../../core/models/api-error.model';
import type { AppointmentDayCount } from '../../../../core/registration/appointment-counts';
import { RegistrationApi } from '../../../../core/registration/registration-api.service';
import { AuthService } from '../../../../core/services/auth.service';
import type { ClinicAppointment } from '../../clinical.model';
import { fullName } from '../../clinical.model';
import { formatDisplayDate } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { REFERRAL_CHANNELS, SPECIALITIES } from '../../masters';

@Component({
  selector: 'app-appointments',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea,
  ],
  templateUrl: './appointments.page.html',
  styleUrl: './appointments.page.scss',
})
export class AppointmentsPage {
  private readonly destroyRef = inject(DestroyRef);
  private loadTicket = 0;
  private readonly store = inject(ClinicalStore);
  private readonly registrationApi = inject(RegistrationApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly formBuilder = inject(FormBuilder);
  readonly booking = signal(false);
  readonly cursor = signal(startOfMonth(new Date()));
  readonly selected = signal(isoDate(new Date()));
  readonly channels = REFERRAL_CHANNELS;
  readonly departments = SPECIALITIES;
  readonly fullName = fullName;
  readonly formatDisplayDate = formatDisplayDate;
  readonly patients = computed(() => this.store.patients());
  readonly monthLabel = computed(() => this.cursor().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }));
  readonly weeks = computed(() => monthWeeks(this.cursor()));
  readonly hospitalCounts = signal<ReadonlyMap<string, AppointmentDayCount>>(new Map());
  readonly countsLoading = signal(false);
  readonly countsError = signal<string | null>(null);
  readonly selectedCount = computed(() => this.hospitalCounts().get(this.selected()) ?? null);
  readonly dayList = computed(() => this.store.appointments().filter((item) => item.date === this.selected()));
  readonly form = this.formBuilder.nonNullable.group({
    mrNo: ['', Validators.required],
    date: [isoDate(new Date()), Validators.required],
    visitKind: ['new' as ClinicAppointment['visitKind']],
    source: ['walk-in' as ClinicAppointment['source']],
    department: ['General medicine', Validators.required],
    doctor: [''],
    purpose: [''],
    complaints: [''],
    referral: ['Walk-in'],
    token: ['Token'],
  });

  constructor() {
    this.route.data.pipe(takeUntilDestroyed()).subscribe((data) => this.booking.set(data['book'] === true));
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe((params) => {
      const mrNo = params.get('mrNo');
      const date = params.get('date');
      if (mrNo) this.form.controls.mrNo.setValue(mrNo);
      if (date) this.form.controls.date.setValue(date);
    });
    effect(() => {
      const cursor = this.cursor();
      const booking = this.booking();
      const hospitalId = this.auth.session()?.doctor?.hospitalId ?? '';
      if (booking) return;
      untracked(() => this.loadMonth(cursor, hospitalId));
    });
  }

  loadMonth(cursor = this.cursor(), hospitalId = this.auth.session()?.doctor?.hospitalId ?? ''): void {
    if (!hospitalId) {
      this.hospitalCounts.set(new Map());
      this.countsError.set('Sign in again so the hospital is known.');
      return;
    }
    const range = monthRange(cursor);
    const ticket = ++this.loadTicket;
    this.countsLoading.set(true);
    this.countsError.set(null);
    this.registrationApi
      .appointmentCounts(hospitalId, range.from, range.to)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => {
          if (ticket !== this.loadTicket) return;
          this.hospitalCounts.set(new Map(rows.map((row) => [row.date, row])));
          this.countsLoading.set(false);
        },
        error: (error: unknown) => {
          if (ticket !== this.loadTicket) return;
          this.hospitalCounts.set(new Map());
          this.countsLoading.set(false);
          this.countsError.set(messageOf(error));
        },
      });
  }

  sameDay(day: Date | null): boolean {
    return !!day && isoDate(day) === this.selected();
  }

  shift(months: number): void {
    const next = new Date(this.cursor());
    next.setMonth(next.getMonth() + months);
    this.cursor.set(startOfMonth(next));
  }

  choose(day: Date | null): void {
    if (!day) return;
    this.selected.set(isoDate(day));
  }

  count(day: Date | null): AppointmentDayCount | null {
    if (!day) return null;
    return this.hospitalCounts().get(isoDate(day)) ?? null;
  }

  patientName(mrNo: string): string {
    const patient = this.store.patient(mrNo);
    return patient ? fullName(patient) : mrNo;
  }

  save(): void {
    const value = this.form.getRawValue();
    if (this.form.invalid) return;
    const item: ClinicAppointment = {
      id: `apt-${Date.now()}`,
      mrNo: value.mrNo,
      date: value.date,
      visitKind: value.visitKind,
      source: value.source,
      department: value.department,
      doctor: value.doctor,
      purpose: value.purpose,
      complaints: value.complaints,
      referral: value.referral,
      token: value.token,
      status: 'booked',
    };
    this.store.saveAppointment(item);
    void this.router.navigateByUrl(`/tabs/patients/${value.mrNo}/assessment`);
  }
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function monthRange(cursor: Date): { from: string; to: string } {
  const start = startOfMonth(cursor);
  const end = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0);
  return { from: isoDate(start), to: isoDate(end) };
}

function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function monthWeeks(cursor: Date): (Date | null)[][] {
  const first = startOfMonth(cursor);
  const lead = first.getDay();
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= days; day += 1) cells.push(new Date(cursor.getFullYear(), cursor.getMonth(), day));
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (Date | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) weeks.push(cells.slice(index, index + 7));
  return weeks;
}
