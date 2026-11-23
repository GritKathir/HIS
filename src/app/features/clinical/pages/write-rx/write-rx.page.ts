import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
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
  IonTextarea,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { AuthService } from '../../../../core/services/auth.service';
import type { MedicineRow, PrescriptionRecord } from '../../clinical.model';
import { plainText } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { PatientHeaderComponent } from '../../components/patient-header.component';
import { RichTextComponent } from '../../components/rich-text.component';
import { readVitals, vitalsControls, VitalsFormComponent } from '../../components/vitals-form.component';
import {
  DURATION_UNITS,
  ICD_CODES,
  INTAKES,
  LAB_TESTS,
  MEDICINES,
  PACKAGES,
  RADIOLOGY_TESTS,
  ROUTES,
  SESSIONS,
} from '../../masters';
import { SpeechService } from '../../speech.service';

@Component({
  selector: 'app-write-rx',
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
    IonTextarea,
    PatientHeaderComponent,
    RichTextComponent,
    VitalsFormComponent,
  ],
  templateUrl: './write-rx.page.html',
})
export class WriteRxPage {
  readonly mrNo = input.required<string>();
  private readonly formBuilder = inject(FormBuilder);
  private readonly store = inject(ClinicalStore);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly speech = inject(SpeechService);
  readonly errors = signal<string[]>([]);
  readonly voiceNote = signal('');
  readonly medicines = signal<MedicineRow[]>([]);
  readonly editing = signal<string | null>(null);
  readonly labTests = LAB_TESTS;
  readonly radiologyTests = RADIOLOGY_TESTS;
  readonly packages = PACKAGES;
  readonly medicineNames = MEDICINES;
  readonly intakes = INTAKES;
  readonly routes = ROUTES;
  readonly sessions = SESSIONS;
  readonly units = DURATION_UNITS;
  readonly icd = ICD_CODES;
  readonly labs = signal<string[]>([]);
  readonly scans = signal<string[]>([]);
  readonly packs = signal<string[]>([]);
  readonly form = this.formBuilder.nonNullable.group({
    investigations: [true],
    medicalPrescription: [true],
    days: [''],
    nextVisit: [''],
    testForNextVisit: [false],
    search: [''],
    vitals: this.formBuilder.nonNullable.group(vitalsControls()),
    cvs: ['S1, S2'],
    abdomen: ['Soft, no tenderness'],
    rxOption: ['' as PrescriptionRecord['rxOption']],
    complaints: [''],
    diagnosis: [''],
    icdCode: [''],
    icdDescription: [''],
    noMedicines: [false],
    newMedicine: [true],
    name: [''],
    duration: [''],
    durationUnit: ['day(s)'],
    intake: ['After food'],
    min: [''],
    route: ['Oral'],
    session: ['Thrice a day'],
    morning: [''],
    afternoon: [''],
    evening: [''],
    night: [''],
    note: [''],
    pharmacy: [''],
    pharmacyAddress: [''],
    instructions: [''],
    dictation: [false],
  });

  constructor() {
    effect(() => {
      const patient = this.store.patient(this.mrNo());
      const assessment = this.store.assessment(this.mrNo());
      if (!patient || this.form.controls.diagnosis.value) return;
      if (assessment) {
        this.form.patchValue({
          complaints: assessment.complaints,
          diagnosis: assessment.provisionalDiagnosis,
          investigations: assessment.investigations,
          medicalPrescription: assessment.medicalPrescription,
          pharmacy: this.auth.session()?.doctor?.pharmacyName ?? '',
        });
      }
    });
  }

  patient(): ReturnType<ClinicalStore['patient']> {
    return this.store.patient(this.mrNo());
  }

  filteredLabs(): string[] {
    const term = this.form.controls.search.value.toLowerCase();
    return this.labTests.filter((item) => item.toLowerCase().includes(term));
  }

  toggle(list: 'labs' | 'scans' | 'packs', name: string): void {
    const target = list === 'labs' ? this.labs : list === 'scans' ? this.scans : this.packs;
    target.update((items) => (items.includes(name) ? items.filter((item) => item !== name) : [...items, name]));
  }

  applyIcd(code: string): void {
    const match = this.icd.find((item) => item.code === code);
    if (!match) return;
    this.form.patchValue({ icdCode: match.code, icdDescription: match.description });
  }

  applyOption(option: PrescriptionRecord['rxOption']): void {
    this.form.controls.rxOption.setValue(option);
    const previous = this.store.prescriptions(this.mrNo())[0];
    if (option === 'auto' || option === 'preferred') {
      this.medicines.set([row('Paracetamol 500 mg'), row('Pantoprazole 40 mg')]);
    } else if ((option === 'refill' || option === 'previous') && previous) {
      this.medicines.set(previous.medicines.map((item) => ({ ...item, id: crypto.randomUUID() })));
    }
  }

  addMedicine(): void {
    if (this.form.controls.noMedicines.value) return;
    const value = this.form.getRawValue();
    if (!value.name.trim()) {
      this.errors.set(['Enter a medicine name.']);
      return;
    }
    const next = row(value.name);
    next.duration = value.duration ? Number(value.duration) : null;
    next.durationUnit = value.durationUnit;
    next.intake = value.intake;
    next.min = value.min ? Number(value.min) : null;
    next.route = value.route;
    next.session = value.session;
    next.morning = value.morning ? Number(value.morning) : null;
    next.afternoon = value.afternoon ? Number(value.afternoon) : null;
    next.evening = value.evening ? Number(value.evening) : null;
    next.night = value.night ? Number(value.night) : null;
    next.note = value.note;
    const id = this.editing();
    this.medicines.update((items) =>
      id ? items.map((item) => (item.id === id ? { ...next, id } : item)) : [...items, next],
    );
    this.editing.set(null);
    this.form.patchValue({ name: '', duration: '', note: '' });
  }

  edit(item: MedicineRow): void {
    this.editing.set(item.id);
    this.form.patchValue({
      name: item.name,
      duration: item.duration?.toString() ?? '',
      durationUnit: item.durationUnit,
      intake: item.intake,
      route: item.route,
      session: item.session,
      morning: item.morning?.toString() ?? '',
      afternoon: item.afternoon?.toString() ?? '',
      evening: item.evening?.toString() ?? '',
      night: item.night?.toString() ?? '',
      note: item.note,
    });
  }

  remove(id: string): void {
    this.medicines.update((items) => items.filter((item) => item.id !== id));
  }

  async dictate(): Promise<void> {
    if (!this.form.controls.dictation.value) return;
    try {
      const text = await this.speech.listen();
      this.voiceNote.set(text);
      this.form.controls.note.setValue(`${this.form.controls.note.value} ${text}`.trim());
    } catch (error) {
      this.errors.set([error instanceof Error ? error.message : 'Voice input failed.']);
    }
  }

  print(): void {
    window.print();
  }

  save(): void {
    const patient = this.patient();
    if (!patient) return;
    const value = this.form.getRawValue();
    const record: PrescriptionRecord = {
      id: crypto.randomUUID(),
      mrNo: patient.mrNo,
      visitId: `V${patient.mrNo.replace(/\D/g, '')}`,
      date: new Date().toISOString().slice(0, 10),
      doctor: patient.doctor,
      speciality: patient.speciality,
      diagnosis: value.diagnosis,
      complaints: value.complaints,
      instructions: value.instructions,
      icdCode: value.icdCode,
      icdDescription: value.icdDescription,
      days: value.days ? Number(value.days) : null,
      nextVisit: value.nextVisit,
      testForNextVisit: value.testForNextVisit,
      labTests: this.labs(),
      radiologyTests: this.scans(),
      packages: this.packs(),
      vitals: readVitals(value.vitals, patient.age, patient.gender),
      cvs: value.cvs,
      abdomen: value.abdomen,
      rxOption: value.rxOption,
      noMedicines: value.noMedicines,
      medicines: value.noMedicines ? [] : this.medicines(),
      pharmacy: value.pharmacy,
      pharmacyAddress: value.pharmacyAddress,
    };
    if (!plainText(record.diagnosis)) {
      this.errors.set(['Diagnosis is required.']);
      return;
    }
    const result = this.store.savePrescription(record);
    if ('errors' in result) {
      this.errors.set(result.errors);
      return;
    }
    void this.router.navigateByUrl(`/tabs/patients/${patient.mrNo}/rx/${result.id}`);
  }
}

function row(name: string): MedicineRow {
  return {
    id: crypto.randomUUID(),
    type: 'Tablet',
    flags: '',
    name,
    duration: 5,
    durationUnit: 'day(s)',
    intake: 'After food',
    min: null,
    route: 'Oral',
    session: 'Thrice a day',
    morning: 1,
    afternoon: 0,
    evening: 1,
    night: 1,
    note: '',
  };
}
