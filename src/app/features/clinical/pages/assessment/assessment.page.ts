import { ChangeDetectionStrategy, Component, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonInput,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { AssessmentRecord, SystemFinding } from '../../clinical.model';
import { ClinicalStore } from '../../clinical.store';
import { PainScaleComponent } from '../../components/pain-scale.component';
import { PatientHeaderComponent } from '../../components/patient-header.component';
import { RichTextComponent } from '../../components/rich-text.component';
import { readVitals, vitalsControls, VitalsFormComponent } from '../../components/vitals-form.component';
import { YesNoComponent } from '../../components/yes-no.component';
import { COMORBIDITIES, doctorsFor, SPECIALITIES, WARDS } from '../../masters';

@Component({
  selector: 'app-assessment',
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
    IonCheckbox,
    PatientHeaderComponent,
    RichTextComponent,
    PainScaleComponent,
    YesNoComponent,
    VitalsFormComponent,
  ],
  templateUrl: './assessment.page.html',
})
export class AssessmentPage {
  readonly mrNo = input.required<string>();
  private readonly formBuilder = inject(FormBuilder);
  private readonly store = inject(ClinicalStore);
  private readonly router = inject(Router);
  readonly errors = signal<string[]>([]);
  readonly comorbidities = signal<string[]>([]);
  readonly systems = signal<SystemFinding[]>([
    { name: 'CVS', finding: 'S1, S2' },
    { name: 'RS', finding: 'NVBS, bilateral' },
    { name: 'Abdomen', finding: 'Soft, no tenderness' },
    { name: 'CNS', finding: 'NFND' },
  ]);
  readonly options = COMORBIDITIES;
  readonly specialities = SPECIALITIES;
  readonly wards = WARDS;
  readonly form = this.formBuilder.nonNullable.group({
    inpatient: [false],
    complaints: [''],
    pastMedical: [''],
    pastSurgical: [''],
    pastInvestigations: [''],
    pain: [null as number | null],
    bowel: [''],
    bladder: [''],
    sleep: [''],
    alcohol: [false],
    smoking: [false],
    gutka: [false],
    exercise: [false],
    diet: [''],
    generalExamination: [''],
    allergies: [false],
    allergyNote: [''],
    maritalStatus: ['Married'],
    marriageDuration: [''],
    occupation: [''],
    husbandName: [''],
    husbandAge: [''],
    husbandOccupation: [''],
    maleConcerns: [''],
    femaleConcerns: [''],
    relationship: [''],
    menses: [''],
    lastMenstrualPeriod: [''],
    cycleFrequency: [''],
    maleDiagnosis: [''],
    femaleDiagnosis: [''],
    followUp: [''],
    visitPurpose: [''],
    investigationsNote: [''],
    vitals: this.formBuilder.nonNullable.group(vitalsControls()),
    localExamination: [''],
    provisionalDiagnosis: [''],
    lineOfManagement: [''],
    others: [''],
    referral: [false],
    assign: [false],
    specialization: [''],
    assignedDoctor: [''],
    investigations: [false],
    medicalPrescription: [false],
    ward: [''],
    bed: [''],
  });

  constructor() {
    effect(() => {
      const mrNo = this.mrNo();
      if (mrNo) untracked(() => this.hydrate());
    });
    this.form.controls.specialization.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      const names = this.doctors();
      if (!names.includes(this.form.controls.assignedDoctor.value)) this.form.controls.assignedDoctor.setValue('');
    });
  }

  patient(): ReturnType<ClinicalStore['patient']> {
    return this.store.patient(this.mrNo());
  }

  doctors(): string[] {
    return doctorsFor(this.form.controls.specialization.value);
  }

  beds(): string[] {
    return this.store.freeBeds(this.form.controls.ward.value, this.mrNo());
  }

  toggleComorbidity(name: string): void {
    this.comorbidities.update((items) =>
      items.includes(name) ? items.filter((item) => item !== name) : [...items, name],
    );
  }

  addSystem(): void {
    this.systems.update((items) => [...items, { name: 'Other', finding: '' }]);
  }

  print(): void {
    window.print();
  }

  save(continueRx: boolean): void {
    const patient = this.patient();
    if (!patient) return;
    const value = this.form.getRawValue();
    const record: AssessmentRecord = {
      mrNo: patient.mrNo,
      visitType: value.inpatient ? 'in-patient' : 'out-patient',
      complaints: value.complaints,
      pastMedical: value.pastMedical,
      pastSurgical: value.pastSurgical,
      pastInvestigations: value.pastInvestigations,
      pain: value.pain,
      comorbidities: this.comorbidities(),
      bowel: value.bowel,
      bladder: value.bladder,
      sleep: value.sleep,
      alcohol: value.alcohol,
      smoking: value.smoking,
      gutka: value.gutka,
      exercise: value.exercise,
      diet: value.diet,
      generalExamination: value.generalExamination,
      allergies: value.allergies,
      allergyNote: value.allergyNote,
      maritalStatus: value.maritalStatus,
      marriageDuration: value.marriageDuration,
      occupation: value.occupation,
      husbandName: value.husbandName,
      husbandAge: value.husbandAge,
      husbandOccupation: value.husbandOccupation,
      maleConcerns: value.maleConcerns,
      femaleConcerns: value.femaleConcerns,
      relationship: value.relationship,
      menses: value.menses,
      lastMenstrualPeriod: value.lastMenstrualPeriod,
      cycleFrequency: value.cycleFrequency,
      maleDiagnosis: value.maleDiagnosis,
      femaleDiagnosis: value.femaleDiagnosis,
      followUp: value.followUp,
      visitPurpose: value.visitPurpose,
      investigationsNote: value.investigationsNote,
      vitals: readVitals(value.vitals, patient.age, patient.gender),
      systems: this.systems(),
      localExamination: value.localExamination,
      provisionalDiagnosis: value.provisionalDiagnosis,
      lineOfManagement: value.lineOfManagement,
      others: value.others,
      referral: value.referral,
      assign: value.assign,
      specialization: value.specialization,
      assignedDoctor: value.assignedDoctor,
      investigations: value.investigations,
      medicalPrescription: value.medicalPrescription,
      ward: value.ward,
      bed: value.bed,
      savedAt: new Date().toISOString(),
    };
    const result = this.store.saveAssessment(record);
    if ('errors' in result) {
      this.errors.set(result.errors);
      queueMicrotask(() => document.querySelector('.clinical-errors')?.scrollIntoView({ block: 'center' }));
      return;
    }
    if (continueRx || value.investigations || value.medicalPrescription) {
      void this.router.navigateByUrl(`/tabs/patients/${patient.mrNo}/rx/new`);
      return;
    }
    void this.router.navigateByUrl(
      value.inpatient ? `/tabs/ward/${patient.mrNo}` : `/tabs/patients/${patient.mrNo}/summary`,
    );
  }

  private hydrate(): void {
    const existing = this.store.assessment(this.mrNo());
    if (!existing) return;
    this.comorbidities.set(existing.comorbidities);
    this.systems.set(existing.systems);
    this.form.patchValue({
      ...existing,
      inpatient: existing.visitType === 'in-patient',
      vitals: {
        height: existing.vitals.height?.toString() ?? '',
        heightUnit: existing.vitals.heightUnit,
        weight: existing.vitals.weight?.toString() ?? '',
        weightUnit: existing.vitals.weightUnit,
        tempF: existing.vitals.tempF?.toString() ?? '',
        systolic: existing.vitals.systolic?.toString() ?? '',
        diastolic: existing.vitals.diastolic?.toString() ?? '',
        pr: existing.vitals.pr?.toString() ?? '',
        rr: existing.vitals.rr?.toString() ?? '',
        spo2: existing.vitals.spo2?.toString() ?? '',
        cbg: existing.vitals.cbg?.toString() ?? '',
      },
    });
  }
}
