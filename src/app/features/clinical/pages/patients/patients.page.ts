import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonSearchbar, IonTitle, IonToolbar } from '@ionic/angular';

import { PressDirective } from '../../../../motion/press.directive';
import { addressLine, fullName } from '../../clinical.model';
import { ClinicalStore } from '../../clinical.store';

@Component({
  selector: 'app-patients',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonSearchbar, IonButton, PressDirective],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>Patients</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="his-page clinical-page">
        <p class="his-kicker">Doctor module</p>
        <h1>Patient list</h1>
        <p class="his-lede">Register a new patient, then assess, prescribe, or admit.</p>
        <ion-button appPress routerLink="/tabs/patients/register">Register patient</ion-button>
        <ion-searchbar
          [value]="query()"
          (ionInput)="query.set($event.detail.value ?? '')"
          placeholder="MR number or name"
        ></ion-searchbar>
        <p>{{ filtered().length }} patients</p>
        @for (patient of filtered(); track patient.mrNo) {
          <a class="patient-card his-glass" [routerLink]="link(patient.mrNo)">
            <strong>{{ patient.mrNo }} · {{ fullName(patient) }}</strong>
            <span>{{ patient.age }} / {{ patient.gender }} · {{ patient.speciality }}</span>
            <span>{{ status(patient.mrNo) }} · {{ addressLine(patient) }}</span>
          </a>
        } @empty {
          <p>No patients match that search.</p>
        }
      </div>
    </ion-content>
  `,
})
export class PatientsPage {
  private readonly store = inject(ClinicalStore);
  readonly query = signal('');
  readonly fullName = fullName;
  readonly addressLine = addressLine;
  readonly filtered = computed(() => {
    const term = this.query().trim().toLowerCase();
    return this.store.patients().filter((patient) => {
      const name = fullName(patient).toLowerCase();
      return !term || patient.mrNo.toLowerCase().includes(term) || name.includes(term);
    });
  });

  status(mrNo: string): string {
    const admission = this.store.admission(mrNo);
    if (!admission) return 'Out-patient';
    return admission.discharged ? 'Discharged' : `In-patient · ${admission.ward} / ${admission.bed}`;
  }

  link(mrNo: string): string {
    const admission = this.store.admission(mrNo);
    return admission && !admission.discharged ? `/tabs/ward/${mrNo}` : `/tabs/patients/${mrNo}/assessment`;
  }
}
