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
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { messageOf } from '../../../../core/models/api-error.model';
import { InpatientDirectory } from '../../../../core/registration/inpatient-directory';
import type { HospitalInpatient } from '../../../../core/registration/inpatient-list';
import { RegistrationApi } from '../../../../core/registration/registration-api.service';
import { AuthService } from '../../../../core/services/auth.service';
import { formatDisplayDate } from '../../clinical.rules';

@Component({
  selector: 'app-ward',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonSearchbar,
    IonSelect,
    IonSelectOption,
  ],
  template: `
    <ion-header>
      <ion-toolbar><ion-title>Patient Details</ion-title></ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="his-page clinical-page">
        <div class="page-head">
          <div>
            <p class="his-kicker">Inpatients</p>
            <h1>Patient Details</h1>
          </div>
          <ion-button routerLink="/tabs/patients/register">Register patient</ion-button>
        </div>
        <section class="filter-panel his-glass" aria-label="Filter patients">
          <div class="filter-row">
            <div class="filter-field">
              <span>Patient type</span>
              <div class="segment" role="group" aria-label="Patient type">
                <button type="button" [class.is-on]="scope() === 'self'" (click)="scope.set('self')">Self</button>
                <button type="button" [class.is-on]="scope() === 'others'" (click)="scope.set('others')">Others</button>
              </div>
            </div>
            <div class="filter-field">
              <span>View</span>
              <div class="segment" role="group" aria-label="View">
                <button type="button" [class.is-on]="view() === 'graphical'" (click)="view.set('graphical')">
                  Graphical
                </button>
                <button type="button" [class.is-on]="view() === 'list'" (click)="view.set('list')">List</button>
              </div>
            </div>
            <div class="filter-field filter-floor">
              <span>Floor</span>
              <ion-select
                interface="popover"
                fill="outline"
                aria-label="Floor"
                [value]="floor()"
                (ionChange)="floor.set($event.detail.value)"
              >
                <ion-select-option value="All">All floors</ion-select-option>
                @for (item of floors(); track item) {
                  <ion-select-option [value]="item">{{ item }}</ion-select-option>
                }
              </ion-select>
            </div>
          </div>
          <ion-searchbar
            label="Search patients"
            [value]="query()"
            (ionInput)="query.set($event.detail.value ?? '')"
            placeholder="Search MR number or name"
          ></ion-searchbar>
          <p class="filter-count">{{ filtered().length }} patients</p>
        </section>
        @if (loading()) {
          <p class="clinical-readonly">Loading hospital patients.</p>
        }
        @if (error(); as message) {
          <p class="clinical-errors" role="alert">{{ message }}</p>
          <ion-button type="button" fill="outline" (click)="load()">Try again</ion-button>
        }
        @if (view() === 'graphical') {
          @for (item of filtered(); track item.mrNo + item.ipNo + item.name) {
            <a class="patient-card his-glass" [routerLink]="['/tabs/ward', item.mrNo]">
              <strong>{{ item.mrNo || 'No MR number' }} · {{ item.name || 'Name not sent' }}</strong>
              <span>{{ item.age }} {{ item.gender }} · {{ item.mobile }} · {{ item.ipNo }}</span>
              <span>{{ item.address1 }} {{ item.address2 }} {{ item.zipcode }}</span>
              <span>{{ item.speciality }} · {{ item.ward }} / {{ item.bed || 'Bed not allocated' }}</span>
              <span>{{ item.doctor }} · {{ item.floor }} · Admitted {{ format(item.admittedAt) }}</span>
            </a>
          } @empty {
            @if (!loading()) {
              <p>No patients on this list.</p>
            }
          }
        } @else {
          <table class="clinical-table">
            <thead>
              <tr>
                <th>MR</th>
                <th>Name</th>
                <th>Ward</th>
              </tr>
            </thead>
            <tbody>
              @for (item of filtered(); track item.mrNo + item.ipNo + item.name) {
                <tr>
                  <td>
                    <a [routerLink]="['/tabs/ward', item.mrNo]">{{ item.mrNo }}</a>
                  </td>
                  <td>{{ item.name }}</td>
                  <td>{{ item.ward }}</td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </ion-content>
  `,
})
export class WardPage {
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);
  private readonly registrationApi = inject(RegistrationApi);
  private readonly directory = inject(InpatientDirectory);
  private loadTicket = 0;
  readonly scope = signal('self');
  readonly view = signal('graphical');
  readonly floor = signal('All');
  readonly query = signal('');
  readonly rows = signal<HospitalInpatient[]>([]);
  readonly floors = signal<string[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly format = formatDisplayDate;
  readonly filtered = computed(() => {
    const term = this.query().trim().toLowerCase();
    return this.rows().filter(
      (item) => !term || item.mrNo.toLowerCase().includes(term) || item.name.toLowerCase().includes(term),
    );
  });

  constructor() {
    effect(() => {
      const scope = this.scope();
      const floor = this.floor();
      const doctor = this.auth.session()?.doctor;
      untracked(() => this.load(doctor?.userId ?? '', doctor?.hospitalId ?? '', scope, floor));
    });
  }

  load(
    doctorId = this.auth.session()?.doctor?.userId ?? '',
    hospitalId = this.auth.session()?.doctor?.hospitalId ?? '',
    scope = this.scope(),
    floor = this.floor(),
  ): void {
    if (!doctorId || !hospitalId) {
      this.rows.set([]);
      this.error.set('Sign in again so the doctor and hospital are known.');
      return;
    }
    const ticket = ++this.loadTicket;
    this.loading.set(true);
    this.error.set(null);
    this.registrationApi
      .inpatients({
        doc_reg_id: doctorId,
        hptl_clinic_id: hospitalId,
        country: 'IN',
        imei: '192.168.10.30',
        type: 'doctor',
        inpat_type: scope,
        floor: floor || 'All',
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (board) => {
          if (ticket !== this.loadTicket) return;
          this.rows.set(board.patients);
          this.directory.remember(board.patients);
          this.floors.set(board.floors.length ? board.floors : uniqueFloors(this.floors(), board.patients));
          this.loading.set(false);
        },
        error: (error: unknown) => {
          if (ticket !== this.loadTicket) return;
          this.rows.set([]);
          this.loading.set(false);
          this.error.set(messageOf(error));
        },
      });
  }
}

function uniqueFloors(current: string[], rows: HospitalInpatient[]): string[] {
  return [...new Set([...current, ...rows.map((row) => row.floor).filter(Boolean)])];
}
