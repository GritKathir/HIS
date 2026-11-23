import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonSearchbar, IonTitle, IonToolbar } from '@ionic/angular';

import type { MedicineRow, PrescriptionRecord } from '../../clinical.model';
import { plainText, formatDisplayDate } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { PatientHeaderComponent } from '../../components/patient-header.component';

@Component({
  selector: 'app-prescription-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, PatientHeaderComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-button slot="start" fill="clear" [routerLink]="['/tabs/patients', mrNo(), 'assessment']">Back</ion-button>
        <ion-title>Prescriptions</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="his-page clinical-page">
        <app-patient-header [patient]="store.patient(mrNo())" />
        <p>{{ rows().length }} prescriptions</p>
        <ion-button [routerLink]="['/tabs/patients', mrNo(), 'rx', 'new']">Write Rx</ion-button>
        <table class="clinical-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Prescription</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.id) {
              <tr>
                <td>{{ format(row.date) }}</td>
                <td>{{ row.doctor }} prescribed for {{ plain(row.diagnosis) }}</td>
                <td><a [routerLink]="['/tabs/patients', mrNo(), 'rx', row.id]">View</a></td>
              </tr>
            } @empty {
              <tr>
                <td colspan="3">No prescriptions yet.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </ion-content>
  `,
})
export class PrescriptionListPage {
  readonly mrNo = input.required<string>();
  readonly store = inject(ClinicalStore);
  readonly plain = plainText;
  readonly format = formatDisplayDate;
  rows(): PrescriptionRecord[] {
    return this.store.prescriptions(this.mrNo());
  }
}

@Component({
  selector: 'app-view-rx',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, IonSearchbar, PatientHeaderComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-button slot="start" fill="clear" [routerLink]="['/tabs/patients', mrNo(), 'rx']">Back</ion-button>
        <ion-title>View Rx</ion-title>
        <ion-button slot="end" fill="clear" class="no-print" (click)="print()">Print</ion-button>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      @if (record(); as rx) {
        <article class="his-page clinical-page">
          <app-patient-header [patient]="store.patient(mrNo())" [visit]="rx.visitId" />
          <p><strong>Mobile</strong> {{ store.patient(mrNo())?.mobile }}</p>
          <p><strong>Diagnosis</strong> {{ plain(rx.diagnosis) }}</p>
          <p><strong>Complaints</strong> {{ plain(rx.complaints) }}</p>
          <p><strong>Instructions</strong> {{ plain(rx.instructions) || 'None' }}</p>
          <ion-searchbar
            [value]="query()"
            (ionInput)="query.set($event.detail.value ?? '')"
            placeholder="Search medicine"
          ></ion-searchbar>
          <table class="clinical-table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Medicine</th>
                <th>Duration</th>
                <th>Session</th>
                <th>Route</th>
                <th>Frequency</th>
                <th>Intake</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              @for (item of filtered(); track item.id) {
                <tr>
                  <td>{{ item.type }}</td>
                  <td>{{ item.name }}</td>
                  <td>{{ item.duration }} {{ item.durationUnit }}</td>
                  <td>{{ item.session }}</td>
                  <td>{{ item.route }}</td>
                  <td>{{ item.morning }}-{{ item.afternoon }}-{{ item.evening }}-{{ item.night }}</td>
                  <td>{{ item.intake }}</td>
                  <td>{{ plain(item.note) }}</td>
                </tr>
              }
            </tbody>
          </table>
        </article>
      } @else {
        <p class="his-page">That prescription is not on this record.</p>
      }
    </ion-content>
  `,
})
export class ViewRxPage {
  readonly mrNo = input.required<string>();
  readonly rxId = input.required<string>();
  readonly store = inject(ClinicalStore);
  readonly query = signal('');
  readonly plain = plainText;
  record(): PrescriptionRecord | null {
    return this.store.prescription(this.rxId());
  }
  filtered(): MedicineRow[] {
    const term = this.query().toLowerCase();
    return (this.record()?.medicines ?? []).filter((item) => item.name.toLowerCase().includes(term));
  }
  print(): void {
    window.print();
  }
}
