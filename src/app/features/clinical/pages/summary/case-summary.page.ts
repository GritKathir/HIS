import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

import { formatDisplayDate, plainText } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { PatientHeaderComponent } from '../../components/patient-header.component';

@Component({
  selector: 'app-case-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IonHeader, IonToolbar, IonTitle, IonContent, IonButton, PatientHeaderComponent],
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-button slot="start" fill="clear" [routerLink]="['/tabs/patients', mrNo(), 'assessment']">Back</ion-button>
        <ion-title>Case summary</ion-title>
        <ion-button slot="end" fill="clear" class="no-print" (click)="print()">Print</ion-button>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <div class="his-page clinical-page">
        @if (patient(); as person) {
          <app-patient-header [patient]="person" [visit]="assessment()?.visitPurpose || ''" />
        } @else {
          <p>This patient is not on the chart.</p>
        }
        @if (assessment(); as visit) {
          <p>
            Visit date <strong>{{ formatDisplayDate(visit.savedAt) }}</strong>
          </p>
          <h2>Personal details</h2>
          <div class="summary-grid">
            <div>
              <p>Marital status</p>
              <strong>{{ visit.maritalStatus || '—' }}</strong>
            </div>
            <div>
              <p>Marriage / infertility duration</p>
              <strong>{{ visit.marriageDuration || '—' }}</strong>
            </div>
            <div>
              <p>Occupation</p>
              <strong>{{ visit.occupation || '—' }}</strong>
            </div>
            <div>
              <p>Husband name</p>
              <strong>{{ visit.husbandName || '—' }}</strong>
            </div>
            <div>
              <p>Husband age</p>
              <strong>{{ visit.husbandAge || '—' }}</strong>
            </div>
            <div>
              <p>Husband occupation</p>
              <strong>{{ visit.husbandOccupation || '—' }}</strong>
            </div>
          </div>
          <h2>Concerns</h2>
          <div class="summary-grid">
            <div>
              <p>Male</p>
              <strong>{{ text(visit.maleConcerns) || '—' }}</strong>
            </div>
            <div>
              <p>Female</p>
              <strong>{{ text(visit.femaleConcerns) || '—' }}</strong>
            </div>
          </div>
          <p>Past surgical history {{ text(visit.pastSurgical) || 'Nil' }}</p>
          <p>Past medical history {{ text(visit.pastMedical) || 'Nil' }}</p>
          <h2>Lifestyle</h2>
          <div class="summary-grid">
            <div>
              <p>Relationship with partner</p>
              <strong>{{ visit.relationship || '—' }}</strong>
            </div>
            <div>
              <p>Bowel</p>
              <strong>{{ visit.bowel || '—' }}</strong>
            </div>
            <div>
              <p>Bladder</p>
              <strong>{{ visit.bladder || '—' }}</strong>
            </div>
            <div>
              <p>Sleep</p>
              <strong>{{ visit.sleep || '—' }}</strong>
            </div>
          </div>
          <h2>Menstrual history</h2>
          <div class="summary-grid">
            <div>
              <p>Menses</p>
              <strong>{{ visit.menses || '—' }}</strong>
            </div>
            <div>
              <p>Last menstrual period</p>
              <strong>{{ visit.lastMenstrualPeriod || '—' }}</strong>
            </div>
            <div>
              <p>Frequency</p>
              <strong>{{ visit.cycleFrequency || '—' }}</strong>
            </div>
          </div>
          <h2>Treatment plan</h2>
          <div class="summary-grid">
            <div>
              <p>Male final diagnosis</p>
              <strong>{{ text(visit.maleDiagnosis) || '—' }}</strong>
            </div>
            <div>
              <p>Female final diagnosis</p>
              <strong>{{ text(visit.femaleDiagnosis) || '—' }}</strong>
            </div>
          </div>
          <p>Follow up {{ visit.followUp || '—' }}</p>
          <h2>Medical investigations</h2>
          <p>{{ text(visit.investigationsNote) || text(visit.pastInvestigations) || '—' }}</p>
          <p>Provisional diagnosis {{ text(visit.provisionalDiagnosis) || '—' }}</p>
        } @else {
          <p>No assessment is saved yet.</p>
          <ion-button [routerLink]="['/tabs/patients', mrNo(), 'assessment']">Open assessment</ion-button>
        }
        <h2>Prescriptions</h2>
        @for (rx of prescriptions(); track rx.id) {
          <article class="his-glass patient-card">
            <strong>{{ formatDisplayDate(rx.date) }} · {{ rx.doctor }}</strong>
            <span>{{ text(rx.diagnosis) || 'No diagnosis' }}</span>
            @for (medicine of rx.medicines; track medicine.id) {
              <span
                >{{ medicine.name }} · {{ medicine.morning }}-{{ medicine.afternoon }}-{{ medicine.evening }}-{{
                  medicine.night
                }}
                {{ medicine.intake }}</span
              >
            }
          </article>
        } @empty {
          <p>No prescriptions for this visit.</p>
        }
        <div class="clinical-actions no-print">
          <ion-button [routerLink]="['/tabs/patients', mrNo(), 'rx', 'new']">Write Rx</ion-button>
          <ion-button fill="outline" [routerLink]="['/tabs/patients', mrNo(), 'rx']">Prescription list</ion-button>
          <ion-button fill="outline" [routerLink]="['/tabs/appointments/book']" [queryParams]="{ mrNo: mrNo() }"
            >Book follow-up</ion-button
          >
        </div>
      </div>
    </ion-content>
  `,
})
export class CaseSummaryPage {
  readonly mrNo = input.required<string>();
  private readonly store = inject(ClinicalStore);
  readonly formatDisplayDate = formatDisplayDate;
  readonly text = plainText;
  readonly patient = computed(() => this.store.patient(this.mrNo()));
  readonly assessment = computed(() => this.store.assessment(this.mrNo()));
  readonly prescriptions = computed(() => this.store.prescriptions(this.mrNo()));

  print(): void {
    window.print();
  }
}
