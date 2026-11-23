import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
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
  private readonly store = inject(ClinicalStore);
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
  readonly counts = computed(() => {
    const map = new Map<string, { total: number; visited: number; missed: number }>();
    for (const item of this.store.appointments()) {
      const row = map.get(item.date) ?? { total: 0, visited: 0, missed: 0 };
      row.total += 1;
      if (item.status === 'visited') row.visited += 1;
      if (item.status === 'missed') row.missed += 1;
      map.set(item.date, row);
    }
    return map;
  });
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
      if (mrNo) this.form.controls.mrNo.setValue(mrNo);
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

  count(day: Date | null): { total: number; visited: number; missed: number } | null {
    if (!day) return null;
    return this.counts().get(isoDate(day)) ?? null;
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
