import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  IonAccordion,
  IonAccordionGroup,
  IonButton,
  IonCheckbox,
  IonContent,
  IonHeader,
  IonInput,
  IonItem,
  IonLabel,
  IonSelect,
  IonSelectOption,
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { AdmissionRecord, ClinicalDocument, ClockTime, FluidEntry, MedicineRow } from '../../clinical.model';
import { emptyTime } from '../../clinical.model';
import { formatDisplayDate } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { ClockFieldComponent } from '../../components/clock-field.component';
import { PainScaleComponent } from '../../components/pain-scale.component';
import { PatientHeaderComponent } from '../../components/patient-header.component';
import { RichTextComponent } from '../../components/rich-text.component';
import { readVitals, vitalsControls, VitalsFormComponent } from '../../components/vitals-form.component';
import { YesNoComponent } from '../../components/yes-no.component';
import {
  ANAESTHESIA_TYPES,
  CHARGE_TYPES,
  DISCHARGE_REASONS,
  DOCTORS,
  FLUID_TYPES,
  GLUCOSE_TYPES,
  HABIT_LEVELS,
  INTAKES,
  PRE_HOSPITAL,
  REPORT_TYPES,
  SESSIONS,
  SIDE_EFFECTS,
  SPECIALITIES,
  WARDS,
} from '../../masters';
import { SpeechService } from '../../speech.service';

@Component({
  selector: 'app-inpatient',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonButton,
    IonCheckbox,
    IonAccordion,
    IonAccordionGroup,
    IonItem,
    IonLabel,
    IonInput,
    IonSelect,
    IonSelectOption,
    IonTextarea,
    PatientHeaderComponent,
    RichTextComponent,
    YesNoComponent,
    VitalsFormComponent,
    PainScaleComponent,
    ClockFieldComponent,
  ],
  templateUrl: './inpatient.page.html',
})
export class InpatientPage {
  readonly mrNo = input.required<string>();
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  readonly store = inject(ClinicalStore);
  private readonly speech = inject(SpeechService);
  readonly errors = signal<string[]>([]);
  readonly notice = signal('');
  readonly medicines = signal<MedicineRow[]>([]);
  readonly documents = signal<ClinicalDocument[]>([]);
  readonly format = formatDisplayDate;
  readonly specialities = SPECIALITIES;
  readonly doctors = DOCTORS.map((item) => item.name);
  readonly wards = WARDS;
  readonly anaesthesiaTypes = ANAESTHESIA_TYPES;
  readonly sideEffects = SIDE_EFFECTS;
  readonly intakes = INTAKES;
  readonly sessions = SESSIONS;
  readonly habits = HABIT_LEVELS;
  readonly preHospital = PRE_HOSPITAL;
  readonly charges = CHARGE_TYPES;
  readonly glucoseTypes = GLUCOSE_TYPES;
  readonly fluidTypes = FLUID_TYPES;
  readonly reportTypes = REPORT_TYPES;
  readonly reasons = DISCHARGE_REASONS;
  readonly form = this.formBuilder.nonNullable.group({
    speciality: ['General medicine'],
    doctor: ['Ananya Rao'],
    consultant: [''],
    ward: [''],
    bed: [''],
    surgeryRequired: ['No' as 'Yes' | 'No'],
    surgery: [''],
    surgeryDate: [''],
    surgeryTime: [emptyTime()],
    surgeon: [''],
    surgeryProcedure: [''],
    anaesthetist: [''],
    anaesthesiaType: [''],
    anaesthesiaProcedure: [''],
    otherFindings: [''],
    sideEffects: [''],
    medicineName: [''],
    intake: ['After food'],
    session: ['Thrice a day'],
    morning: [''],
    evening: [''],
    night: [''],
    vitals: this.formBuilder.nonNullable.group(vitalsControls()),
    chiefComplaints: [''],
    presentIllness: [''],
    pastMedical: [''],
    investigation: [''],
    generalExamination: [''],
    localExamination: [''],
    dietRegime: [''],
    provisionalDiagnosis: [''],
    smoking: ['Never'],
    alcohol: ['Never'],
    preHospitalization: ['Home'],
    allergies: [false],
    allergyNote: [''],
    pain: [null as number | null],
    visitDoctor: ['Ananya Rao'],
    billable: [false],
    observations: [''],
    charge: [''],
    from: [''],
    to: [''],
    startTime: [emptyTime()],
    endTime: [emptyTime()],
    glucoseType: ['Before food'],
    fasting: [''],
    fluidTime: [emptyTime()],
    direction: ['Input' as FluidEntry['direction']],
    fluidType: ['Oral'],
    fluid: [''],
    amount: [''],
    reportType: [''],
    reportName: [''],
    disease: [''],
    documentDate: [''],
    dischargeDate: [''],
    dischargeTime: [emptyTime()],
    dischargeReason: [''],
    dictation: [false],
  });
  private loaded = false;
  fileName = '';
  fileData = '';

  constructor() {
    effect(() => {
      const admission = this.store.admission(this.mrNo());
      if (!admission || this.loaded) return;
      this.loaded = true;
      this.medicines.set(admission.medicines);
      this.documents.set(admission.documents);
      this.form.patchValue({
        ...admission,
        vitals: {
          height: admission.vitals.height?.toString() ?? '',
          heightUnit: admission.vitals.heightUnit,
          weight: admission.vitals.weight?.toString() ?? '',
          weightUnit: admission.vitals.weightUnit,
          tempF: admission.vitals.tempF?.toString() ?? '',
          systolic: admission.vitals.systolic?.toString() ?? '',
          diastolic: admission.vitals.diastolic?.toString() ?? '',
          pr: admission.vitals.pr?.toString() ?? '',
          rr: admission.vitals.rr?.toString() ?? '',
          spo2: admission.vitals.spo2?.toString() ?? '',
          cbg: admission.vitals.cbg?.toString() ?? '',
        },
      });
    });
  }

  patient(): ReturnType<ClinicalStore['patient']> {
    return this.store.patient(this.mrNo());
  }
  admission(): ReturnType<ClinicalStore['admission']> {
    return this.store.admission(this.mrNo());
  }
  beds(): string[] {
    return this.store.freeBeds(this.form.controls.ward.value, this.mrNo());
  }

  addMedicine(): void {
    const value = this.form.getRawValue();
    if (!value.medicineName.trim()) return;
    const item: MedicineRow = {
      id: crypto.randomUUID(),
      type: 'Tablet',
      flags: '',
      name: value.medicineName,
      duration: null,
      durationUnit: 'day(s)',
      intake: value.intake,
      min: null,
      route: 'Oral',
      session: value.session,
      morning: value.morning ? Number(value.morning) : null,
      afternoon: null,
      evening: value.evening ? Number(value.evening) : null,
      night: value.night ? Number(value.night) : null,
      note: '',
    };
    this.medicines.update((items) => [item, ...items]);
    this.form.patchValue({ medicineName: '' });
  }

  addVisit(): void {
    const admission = this.current();
    if (!admission) return;
    const value = this.form.getRawValue();
    admission.visits.unshift({
      id: crypto.randomUUID(),
      doctor: value.visitDoctor,
      date: formatDisplayDate(new Date().toISOString()),
      time: clockLabel(value.startTime),
      billable: value.billable,
      observations: value.observations,
    });
    this.notice.set('Doctor visit added.');
    this.form.patchValue({ observations: '' });
  }

  addService(): void {
    const admission = this.current();
    if (!admission) return;
    const value = this.form.getRawValue();
    if (value.to && value.from && value.to < value.from) {
      this.errors.set(['End date cannot be before the start date.']);
      return;
    }
    admission.services.unshift({
      id: crypto.randomUUID(),
      charge: value.charge,
      createdAt: new Date().toISOString(),
      start: `${value.from} ${clockLabel(value.startTime)}`,
      end: `${value.to} ${clockLabel(value.endTime)}`,
      quantity: 1,
    });
    this.notice.set('Service added. Charges are ready for billing.');
  }

  addGlucose(): void {
    const admission = this.current();
    if (!admission || !this.form.controls.fasting.value) return;
    admission.glucose.unshift({
      id: crypto.randomUUID(),
      type: this.form.controls.glucoseType.value,
      fasting: Number(this.form.controls.fasting.value),
      at: new Date().toISOString(),
    });
    this.notice.set('Blood glucose saved.');
  }

  addFluid(): void {
    const admission = this.current();
    const amount = Number(this.form.controls.amount.value);
    if (!admission || amount < 0 || Number.isNaN(amount)) {
      this.errors.set(['Fluid amount must be a whole number, 0 or more.']);
      return;
    }
    admission.fluids.unshift({
      id: crypto.randomUUID(),
      time: clockLabel(this.form.controls.fluidTime.value),
      direction: this.form.controls.direction.value,
      fluidType: this.form.controls.fluidType.value,
      fluid: this.form.controls.fluid.value,
      amount,
    });
    this.notice.set('Fluid entry saved.');
  }

  onFile(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.fileName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      this.fileData = String(reader.result ?? '');
    };
    reader.readAsDataURL(file);
  }

  saveDocument(): void {
    const value = this.form.getRawValue();
    const result = this.store.addDocument(this.mrNo(), {
      id: crypto.randomUUID(),
      reportType: value.reportType,
      reportName: value.reportName,
      disease: value.disease,
      documentDate: value.documentDate,
      fileName: this.fileName,
      dataUrl: this.fileData,
    });
    if ('errors' in result) this.errors.set(result.errors);
    else {
      this.documents.set(this.store.admission(this.mrNo())?.documents ?? []);
      this.notice.set('Report uploaded.');
    }
  }

  consent(): void {
    this.store.recordConsent(this.mrNo());
    this.notice.set('Consent recorded for this admission.');
  }

  async dictate(): Promise<void> {
    if (!this.form.controls.dictation.value) return;
    try {
      const text = await this.speech.listen();
      this.form.controls.observations.setValue(`${this.form.controls.observations.value} ${text}`.trim());
    } catch (error) {
      this.errors.set([error instanceof Error ? error.message : 'Voice input failed.']);
    }
  }

  update(): void {
    const admission = this.current();
    const patient = this.patient();
    if (!admission || !patient) return;
    const value = this.form.getRawValue();
    const next: AdmissionRecord = {
      ...admission,
      speciality: value.speciality,
      doctor: value.doctor,
      consultant: value.consultant,
      ward: value.ward,
      bed: value.bed,
      surgeryRequired: value.surgeryRequired,
      surgery: value.surgery,
      surgeryDate: value.surgeryDate,
      surgeryTime: value.surgeryTime,
      surgeon: value.surgeon,
      surgeryProcedure: value.surgeryProcedure,
      anaesthetist: value.anaesthetist,
      anaesthesiaType: value.anaesthesiaType,
      anaesthesiaProcedure: value.anaesthesiaProcedure,
      otherFindings: value.otherFindings,
      sideEffects: value.sideEffects,
      medicines: this.medicines(),
      chiefComplaints: value.chiefComplaints,
      presentIllness: value.presentIllness,
      pastMedical: value.pastMedical,
      investigation: value.investigation,
      generalExamination: value.generalExamination,
      localExamination: value.localExamination,
      dietRegime: value.dietRegime,
      provisionalDiagnosis: value.provisionalDiagnosis,
      smoking: value.smoking,
      alcohol: value.alcohol,
      preHospitalization: value.preHospitalization,
      allergies: value.allergies,
      allergyNote: value.allergyNote,
      pain: value.pain,
      vitals: readVitals(value.vitals, patient.age, patient.gender),
    };
    const result = this.store.updateAdmission(next);
    if ('errors' in result) this.errors.set(result.errors);
    else this.notice.set('In-patient record updated.');
  }

  discharge(): void {
    const value = this.form.getRawValue();
    const result = this.store.discharge(this.mrNo(), value.dischargeDate, value.dischargeTime, value.dischargeReason);
    if ('errors' in result) this.errors.set(result.errors);
    else void this.router.navigateByUrl('/tabs/ward');
  }

  print(): void {
    window.print();
  }

  goBack(): void {
    if (window.history.length > 1) this.location.back();
    else void this.router.navigateByUrl('/tabs/ward');
  }

  private current(): AdmissionRecord | null {
    return this.store.admission(this.mrNo());
  }
}

function clockLabel(time: ClockTime): string {
  return `${time.hour}:${time.minute} ${time.period}`;
}
