import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { catchError, forkJoin, of } from 'rxjs';

import { messageOf } from '../../../../core/models/api-error.model';
import { InpatientApi } from '../../../../core/registration/inpatient-api.service';
import type {
  CatalogOption,
  ChargeLine,
  FluidLine,
  InpatientDetail,
  NoteLine,
  VisitLine,
} from '../../../../core/registration/inpatient-catalog';
import { InpatientDirectory } from '../../../../core/registration/inpatient-directory';
import { admissionUpdate, clock24 } from '../../../../core/registration/inpatient-payload';
import { AuthService } from '../../../../core/services/auth.service';
import { fileToPayload } from '../../../../core/utils/image-base64';
import type {
  AdmissionRecord,
  ClinicalDocument,
  ClinicalPatient,
  ClockTime,
  FluidEntry,
  MedicineRow,
} from '../../clinical.model';
import { emptyTime } from '../../clinical.model';
import { formatDisplayDate } from '../../clinical.rules';
import { ClinicalStore } from '../../clinical.store';
import { ClockFieldComponent } from '../../components/clock-field.component';
import { PainScaleComponent } from '../../components/pain-scale.component';
import { PatientHeaderComponent } from '../../components/patient-header.component';
import { RichTextComponent } from '../../components/rich-text.component';
import { readVitals, vitalsControls, VitalsFormComponent } from '../../components/vitals-form.component';
import { YesNoComponent } from '../../components/yes-no.component';
import { DISCHARGE_REASONS, HABIT_LEVELS, INTAKES, PRE_HOSPITAL } from '../../masters';
import { InpatientVoiceComponent } from '../../voice/inpatient-voice.component';
import type { VoiceTranscript } from '../../voice/inpatient-voice.service';

interface DraftMedicine {
  id: string;
  productId: string;
  name: string;
  morning: string;
  afternoon: string;
  evening: string;
  night: string;
  intake: string;
  sessionId: string;
  sessionLabel: string;
}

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
    InpatientVoiceComponent,
  ],
  templateUrl: './inpatient.page.html',
})
export class InpatientPage {
  readonly mrNo = input.required<string>();
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  readonly store = inject(ClinicalStore);
  private readonly inpatientApi = inject(InpatientApi);
  private readonly directory = inject(InpatientDirectory);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly errors = signal<string[]>([]);
  readonly notice = signal('');
  readonly medicines = signal<MedicineRow[]>([]);
  readonly draftMedicines = signal<DraftMedicine[]>([]);
  readonly editingMedicineId = signal('');
  readonly documents = signal<ClinicalDocument[]>([]);
  readonly format = formatDisplayDate;
  readonly specialities = signal<CatalogOption[]>([]);
  readonly doctors = signal<CatalogOption[]>([]);
  readonly surgeons = signal<CatalogOption[]>([]);
  readonly wards = signal<CatalogOption[]>([]);
  readonly bedOptions = signal<CatalogOption[]>([]);
  readonly anaesthetists = signal<CatalogOption[]>([]);
  readonly anaesthesiaTypes = signal<CatalogOption[]>([]);
  readonly sideEffects = signal<CatalogOption[]>([]);
  readonly sessions = signal<CatalogOption[]>([]);
  readonly charges = signal<CatalogOption[]>([]);
  readonly fluidCatalog = signal<CatalogOption[]>([]);
  readonly reportTypes = signal<CatalogOption[]>([]);
  readonly medicineHits = signal<CatalogOption[]>([]);
  readonly doctorHits = signal<CatalogOption[]>([]);
  readonly detail = signal<InpatientDetail | null>(null);
  readonly visits = signal<VisitLine[]>([]);
  readonly chargeLines = signal<ChargeLine[]>([]);
  readonly notes = signal<NoteLine[]>([]);
  readonly fluidLines = signal<FluidLine[]>([]);
  readonly selectedMedicine = signal<CatalogOption | null>(null);
  readonly selectedVisitDoctor = signal<CatalogOption | null>(null);
  readonly visible = computed(() => this.detail() !== null || this.store.admission(this.mrNo()) !== null);
  readonly intakes = INTAKES;
  readonly habits = HABIT_LEVELS;
  readonly preHospital = PRE_HOSPITAL;
  readonly glucoseSessions = ['Morning', 'Afternoon', 'Evening', 'Night'];
  readonly fluidDirection = signal('input');
  readonly fluidChoices = computed(() =>
    this.fluidCatalog().filter((item) => !item.extra || item.extra === this.fluidDirection()),
  );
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
    afternoon: [''],
    evening: [''],
    night: [''],
    rs: [''],
    cns: [''],
    abd: [''],
    cvs: [''],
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
    visitQuery: [''],
    visitDoctor: [''],
    billable: [false],
    observations: [''],
    chargeQuery: [''],
    charge: [''],
    from: [''],
    to: [''],
    startTime: [emptyTime()],
    endTime: [emptyTime()],
    glucoseType: ['Afternoon'],
    fasting: [''],
    fluidTime: [emptyTime()],
    direction: ['Input' as FluidEntry['direction']],
    fluidType: [''],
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
  private openedFor = '';
  fileName = '';
  fileData = '';

  constructor() {
    effect(() => {
      const mrNo = this.mrNo();
      untracked(() => this.openChart(mrNo));
    });
  }

  private openChart(mrNo: string): void {
    if (this.openedFor === mrNo) return;
    this.openedFor = mrNo;
    const admission = this.store.admission(mrNo);
    if (admission) {
      this.medicines.set(admission.medicines);
      this.documents.set(admission.documents);
    }
    this.loadLookups();
    const row = this.directory.find(mrNo);
    const hospitalId = this.auth.session()?.doctor?.hospitalId ?? '';
    if (!row?.inpatientId || !hospitalId) return;
    this.inpatientApi
      .detail({
        inpat_id: row.inpatientId,
        mobile: row.cipherMobile,
        fname: row.cipherFirst,
        lname: row.cipherLast,
        country: 'IN',
        hptl_id: hospitalId,
        type: 'Existing',
        is_doc: 1,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (detail) => this.applyDetail(detail),
        error: (error: unknown) => this.errors.set([messageOf(error)]),
      });
  }

  private loadLookups(): void {
    const hospitalId = this.auth.session()?.doctor?.hospitalId ?? '';
    if (!hospitalId) return;
    const empty = of([] as CatalogOption[]);
    forkJoin({
      surgeons: this.inpatientApi.surgeons(hospitalId).pipe(catchError(() => empty)),
      specialities: this.inpatientApi.specialities(hospitalId).pipe(catchError(() => empty)),
      anaesthetists: this.inpatientApi.anaesthetists(hospitalId).pipe(catchError(() => empty)),
      anaesthesiaTypes: this.inpatientApi.anaesthesiaTypes().pipe(catchError(() => empty)),
      sideEffects: this.inpatientApi.sideEffects().pipe(catchError(() => empty)),
      wards: this.inpatientApi.wards(hospitalId).pipe(catchError(() => empty)),
      fluids: this.inpatientApi.fluidTypes().pipe(catchError(() => empty)),
      sessions: this.inpatientApi.intakeSessions().pipe(catchError(() => empty)),
      reports: this.inpatientApi.reportTypes().pipe(catchError(() => empty)),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((lists) => {
        this.surgeons.set(lists.surgeons);
        this.specialities.set(lists.specialities);
        this.anaesthetists.set(lists.anaesthetists);
        this.anaesthesiaTypes.set(lists.anaesthesiaTypes);
        this.sideEffects.set(lists.sideEffects);
        this.wards.set(lists.wards);
        this.fluidCatalog.set(lists.fluids);
        this.sessions.set(lists.sessions);
        this.reportTypes.set(lists.reports);
        const detail = this.detail();
        if (detail) this.onSpecialityId(detail.specialityId);
      });
  }

  private applyDetail(detail: InpatientDetail): void {
    this.detail.set(detail);
    this.visits.set(detail.visits);
    this.chargeLines.set(detail.charges);
    this.notes.set(detail.notes);
    this.fluidLines.set(detail.fluids);
    this.medicines.set(
      detail.medicines.map((item) => ({
        id: item.name,
        type: '',
        flags: '',
        name: item.name,
        duration: null,
        durationUnit: 'day(s)',
        intake: item.intake,
        min: null,
        route: '',
        session: item.intakeId,
        morning: Number(item.morning) || null,
        afternoon: Number(item.afternoon) || null,
        evening: Number(item.evening) || null,
        night: Number(item.night) || null,
        note: '',
      })),
    );
    this.form.patchValue({
      speciality: detail.specialityId,
      doctor: detail.doctorId,
      ward: detail.wardId,
      surgeon: detail.surgeonId,
      anaesthetist: detail.anaesthetistId,
      surgeryRequired: detail.surgeryRequired === 'Yes' ? 'Yes' : 'No',
      surgery: detail.surgeryName,
      surgeryDate: detail.surgeryDate,
      surgeryTime: clockFrom(detail.surgeryTime),
    });
    this.onWard(detail.wardId);
    this.onSpecialityId(detail.specialityId);
  }

  private onSpecialityId(specialityId: string): void {
    this.onSpeciality(specialityId);
  }

  patient(): ReturnType<ClinicalStore['patient']> {
    return this.store.patient(this.mrNo());
  }
  admission(): ReturnType<ClinicalStore['admission']> {
    return this.store.admission(this.mrNo());
  }
  headerPatient(): ClinicalPatient | null {
    const detail = this.detail();
    const local = this.patient();
    if (!detail) return local;
    return {
      mrNo: detail.mrNo,
      photo: '',
      salutation: detail.salutation,
      firstName: detail.firstName,
      middleName: detail.middleName,
      lastName: detail.lastName,
      dob: '',
      age: Number(detail.age) || 0,
      gender: detail.gender,
      mobile: detail.mobile,
      email: '',
      aadhaar: '',
      whatsapp: '',
      passport: '',
      emergency: [
        { relation: '', name: '', number: '' },
        { relation: '', name: '', number: '' },
      ],
      bloodGroup: '',
      language: '',
      donateBlood: false,
      idProofName: '',
      idProofData: '',
      address1: detail.address1,
      address2: detail.address2,
      zipcode: detail.zipcode,
      location: detail.location,
      district: detail.city,
      state: detail.state,
      country: '',
      referralChannel: '',
      doctor: detail.doctorName,
      speciality: this.specialities().find((item) => item.id === detail.specialityId)?.label ?? '',
      occupation: '',
      caretaker: '',
      mlc: detail.mlc === 'Yes',
      modeOfPayment: '',
    };
  }

  onWard(wardId: string): void {
    const hospitalId = this.auth.session()?.doctor?.hospitalId ?? '';
    if (!hospitalId || !wardId) return;
    this.inpatientApi
      .beds(hospitalId, wardId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.bedOptions.set(rows),
        error: (error: unknown) => this.errors.set([messageOf(error)]),
      });
  }

  onSpecialityChange(event: CustomEvent<{ value?: string }>): void {
    this.onSpeciality(String(event.detail?.value ?? ''));
  }

  onWardChange(event: CustomEvent<{ value?: string }>): void {
    this.onWard(String(event.detail?.value ?? ''));
  }

  onDirection(event: CustomEvent<{ value?: string }>): void {
    this.fluidDirection.set(String(event.detail?.value ?? 'input').toLowerCase());
  }

  onSpeciality(specialityId: string): void {
    const hospitalId = this.auth.session()?.doctor?.hospitalId ?? '';
    const name = this.specialities().find((item) => item.id === specialityId)?.label ?? '';
    if (!hospitalId || !name) return;
    this.inpatientApi
      .doctors(hospitalId, name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.doctors.set(rows),
        error: (error: unknown) => this.errors.set([messageOf(error)]),
      });
  }

  searchVisitDoctors(): void {
    const hospitalId = this.auth.session()?.doctor?.hospitalId ?? '';
    const name = this.form.controls.visitQuery.value.trim();
    if (!hospitalId || name.length < 2) return;
    this.inpatientApi
      .searchDoctors(hospitalId, name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.doctorHits.set(rows),
        error: (error: unknown) => this.errors.set([messageOf(error)]),
      });
  }

  chooseVisitDoctor(doctor: CatalogOption): void {
    this.selectedVisitDoctor.set(doctor);
    this.form.controls.visitDoctor.setValue(doctor.id);
    this.form.controls.visitQuery.setValue(doctor.label);
    this.doctorHits.set([]);
  }

  searchMedicines(): void {
    const doctorId = this.auth.session()?.doctor?.userId ?? '';
    const name = this.form.controls.medicineName.value.trim();
    if (!doctorId || name.length < 2) return;
    this.inpatientApi
      .searchMedicines(doctorId, name, '55')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.medicineHits.set(rows),
        error: (error: unknown) => this.errors.set([messageOf(error)]),
      });
  }

  chooseMedicine(medicine: CatalogOption): void {
    this.selectedMedicine.set(medicine);
    this.form.controls.medicineName.setValue(medicine.label);
    this.medicineHits.set([]);
  }

  searchCharges(): void {
    const hospitalId = this.auth.session()?.doctor?.hospitalId ?? '';
    const name = this.form.controls.chargeQuery.value.trim();
    if (!hospitalId || !name) return;
    this.inpatientApi
      .charges(hospitalId, this.form.controls.ward.value, name)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (rows) => this.charges.set(rows),
        error: (error: unknown) => this.errors.set([messageOf(error)]),
      });
  }

  addMedicine(): void {
    const medicine = this.selectedMedicine();
    const value = this.form.getRawValue();
    const name = value.medicineName.trim();
    if (!medicine || medicine.label !== name) {
      this.errors.set(['Search and choose a hospital medicine first.']);
      return;
    }
    const session = this.sessions().find((item) => item.id === value.session);
    const row: DraftMedicine = {
      id: this.editingMedicineId() || crypto.randomUUID(),
      productId: medicine.id,
      name: medicine.label,
      morning: value.morning || '0',
      afternoon: value.afternoon || '0',
      evening: value.evening || '0',
      night: value.night || '0',
      intake: value.intake,
      sessionId: value.session,
      sessionLabel: session?.label || value.session,
    };
    this.draftMedicines.update((items) => {
      const index = items.findIndex((item) => item.id === row.id);
      if (index < 0) return [row, ...items];
      return items.map((item) => (item.id === row.id ? row : item));
    });
    const updated = Boolean(this.editingMedicineId());
    this.editingMedicineId.set('');
    this.selectedMedicine.set(null);
    this.form.patchValue({ medicineName: '', morning: '', afternoon: '', evening: '', night: '' });
    this.errors.set([]);
    this.notice.set(updated ? 'Medicine updated. Save when the list is complete.' : 'Medicine added. Save when the list is complete.');
  }

  editMedicine(row: DraftMedicine): void {
    this.editingMedicineId.set(row.id);
    this.selectedMedicine.set({ id: row.productId, label: row.name });
    this.form.patchValue({
      medicineName: row.name,
      morning: row.morning,
      afternoon: row.afternoon,
      evening: row.evening,
      night: row.night,
      intake: row.intake,
      session: row.sessionId,
    });
  }

  removeMedicine(id: string): void {
    this.draftMedicines.update((items) => items.filter((item) => item.id !== id));
    if (this.editingMedicineId() === id) {
      this.editingMedicineId.set('');
    }
  }

  saveMedicines(): void {
    const detail = this.detail();
    const rows = this.draftMedicines();
    if (!detail || rows.length === 0) {
      this.errors.set(['Add at least one medicine before saving.']);
      return;
    }
    this.post(
      'inpat/siom',
      {
        inpatient_id: detail.inpatientId,
        created_by: this.doctorName(),
        medicines: rows.map((item) => ({
          product_name: item.name,
          product_id: item.productId,
          morning: item.morning || '0',
          afternoon: item.afternoon || '0',
          evening: item.evening || '0',
          night: item.night || '0',
          intake: Number(item.sessionId) || 0,
          time_duration: item.intake,
        })),
        country: 'IN',
      },
      'Medicine list saved.',
      () => {
        this.draftMedicines.set([]);
        this.editingMedicineId.set('');
      },
    );
  }

  addVisit(): void {
    const detail = this.detail();
    const value = this.form.getRawValue();
    if (!detail || !value.visitDoctor) {
      this.errors.set(['Search and choose the visiting doctor.']);
      return;
    }
    this.post(
      'inpat/sdv',
      {
        inpatient_id: detail.inpatientId,
        doc_reg_id: value.visitDoctor,
        is_consultant: '0',
        is_billable: value.billable ? '1' : '0',
        remarks: value.observations,
        created_by: this.doctorName(),
        hosp_clinic_id: this.hospitalId(),
      },
      'Doctor visit saved.',
    );
  }

  removeVisit(visit: VisitLine): void {
    const detail = this.detail();
    if (!detail) return;
    this.post(
      'inpat/ddv',
      { inpatient_id: detail.inpatientId, doc_reg_id: visit.doctorId, date: visit.date, time: visit.time },
      'Doctor visit removed.',
    );
  }

  addService(): void {
    const detail = this.detail();
    const value = this.form.getRawValue();
    if (!detail || !value.charge) {
      this.errors.set(['Find a charge type before saving the service.']);
      return;
    }
    if (value.to && value.from && value.to < value.from) {
      this.errors.set(['End date cannot be before the start date.']);
      return;
    }
    this.post(
      'inpat/sost',
      {
        inpatient_id: detail.inpatientId,
        country: 'IN',
        created_by: 'doctor',
        bill_charge_id: value.charge,
        start_time: clock24(value.startTime),
        end_time: clock24(value.endTime),
        quantity: 1,
        from_date: value.from,
        to_date: value.to,
      },
      'Service saved.',
    );
  }

  addGlucose(): void {
    const detail = this.detail();
    const value = this.form.getRawValue();
    if (!detail || !value.fasting) return;
    const now = new Date();
    this.post(
      'lifestyle/sgr',
      {
        client_reg_id: detail.clientRegId,
        created_date: now.toISOString().slice(0, 10),
        created_time: clock24({
          hour: String(now.getHours() % 12 || 12).padStart(2, '0'),
          minute: String(now.getMinutes()).padStart(2, '0'),
          period: now.getHours() >= 12 ? 'PM' : 'AM',
        }),
        session: value.glucoseType,
        relation_id: this.directory.find(this.mrNo())?.relationId || '1',
        random: '',
        life_style_id: detail.lifeStyleId,
        country: 'IN',
        inpatient_id: detail.inpatientId,
        created_by: this.doctorName(),
        quantity: '1',
        fasting: value.fasting,
      },
      'Blood glucose saved.',
    );
  }

  addFluid(): void {
    const detail = this.detail();
    const value = this.form.getRawValue();
    const amount = Number(value.amount);
    if (!detail || amount < 0 || Number.isNaN(amount) || !value.fluidType) {
      this.errors.set(['Choose a fluid type and enter an amount of 0 or more.']);
      return;
    }
    this.post(
      'inpat/siio',
      {
        inpatient_id: detail.inpatientId,
        time: clock24(value.fluidTime),
        fluid: value.fluid || this.fluidChoices().find((item) => item.id === value.fluidType)?.label || value.fluidType,
        fluid_type: value.fluidType,
        input_output: value.direction.toLowerCase(),
        volume: value.amount,
        created_by: this.doctorName(),
        country: 'IN',
      },
      'Fluid entry saved.',
    );
  }

  saveVitals(): void {
    const detail = this.detail();
    const person = this.headerPatient();
    if (!detail || !person) return;
    const value = this.form.getRawValue();
    const vitals = readVitals(value.vitals, person.age, person.gender);
    const now = new Date();
    this.post(
      'lifestyle/svt',
      {
        client_reg_id: detail.clientRegId,
        relation_id: this.directory.find(this.mrNo())?.relationId || '1',
        height: vitals.height ?? '',
        height_measure: vitals.heightUnit,
        weight: vitals.weight ?? '',
        weight_measure: vitals.weightUnit,
        bmi: vitals.bmi ?? 0,
        bmr: vitals.bmr ?? 0,
        temparature: vitals.tempF === null ? '' : `${vitals.tempF} F`,
        blood_pressure:
          vitals.systolic !== null && vitals.diastolic !== null ? `${vitals.systolic} / ${vitals.diastolic}` : '',
        rstxt: value.rs,
        rrtxt: vitals.rr ?? '',
        spo2: vitals.spo2 ?? '',
        cns_txt: value.cns,
        abd_txt: value.abd,
        pr_txt: vitals.pr ?? '',
        cvs: value.cvs,
        cbg_txt: vitals.cbg ?? '',
        date: now.toISOString().slice(0, 10),
        time: clock24({
          hour: String(now.getHours() % 12 || 12).padStart(2, '0'),
          minute: String(now.getMinutes()).padStart(2, '0'),
          period: now.getHours() >= 12 ? 'PM' : 'AM',
        }),
        country: 'IN',
      },
      'Vitals saved.',
    );
  }

  async onFile(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.fileName = file.name;
    const encoded = await fileToPayload(file);
    this.fileData = encoded.preview || `data:${file.type || 'application/octet-stream'};base64,${encoded.base64}`;
  }

  saveDocument(): void {
    const detail = this.detail();
    const value = this.form.getRawValue();
    if (!detail || !this.fileData || !value.reportType) {
      this.errors.set(['Choose a report type and a file.']);
      return;
    }
    this.post(
      'gen/cudoc',
      {
        document_date: value.documentDate,
        country: 'IN',
        document_type: Number(value.reportType),
        disease: value.disease,
        report_name: value.reportName,
        document: this.fileData,
      },
      'Report uploaded.',
    );
  }

  consent(): void {
    this.store.recordConsent(this.mrNo());
    this.notice.set('Consent recorded for this admission.');
  }

  applyVoice(result: VoiceTranscript): void {
    if (result.mode === 'prescription') {
      this.form.controls.medicineName.setValue(result.text);
      this.notice.set('Medicine transcript is in Medicine name. Search the hospital list, then add it.');
      return;
    }
    if (result.mode === 'diagnostic') {
      this.appendField('investigation', result.text);
      this.notice.set('Diagnostic transcript added to Investigation.');
      return;
    }
    if (result.mode === 'conversation') {
      this.appendField('chiefComplaints', result.text);
      this.notice.set('Conversation transcript added to Chief complaints.');
      return;
    }
    this.form.controls.dictation.setValue(true);
    this.appendField('observations', result.text);
    this.notice.set('Dictation added to observations.');
  }

  private appendField(
    name: 'investigation' | 'chiefComplaints' | 'observations',
    text: string,
  ): void {
    const prior = String(this.form.controls[name].value ?? '').trim();
    this.form.controls[name].setValue(prior ? `${prior}\n${text}` : text);
  }

  update(): void {
    const detail = this.detail();
    const value = this.form.getRawValue();
    if (!detail) {
      this.errors.set(['The hospital chart is not loaded.']);
      return;
    }
    const bed = this.bedOptions().find((item) => item.id === value.bed)?.extra || detail.bed;
    this.post(
      'inpat/updaadm',
      admissionUpdate({
        detail,
        doctorId: this.doctorId(),
        doctorName: this.doctorName(),
        hospitalId: this.hospitalId(),
        specialityId: value.speciality,
        wardId: value.ward,
        bedNo: bed,
        surgeryRequired: value.surgeryRequired,
        surgeryName: value.surgery,
        surgeryDate: value.surgeryDate,
        surgeryTime: clock24(value.surgeryTime),
        surgeonId: value.surgeon,
        anaesthetistId: value.anaesthetist,
        dischargeTime: value.dischargeDate ? clock24(value.dischargeTime) : '',
        dischargeReason: value.dischargeReason,
      }),
      'In-patient record updated.',
    );
    const admission = this.current();
    const patient = this.patient();
    if (!admission || !patient) return;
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

  private post(path: string, body: Record<string, unknown>, done: string, after?: () => void): void {
    this.inpatientApi
      .save(path, body)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (message) => {
          this.errors.set([]);
          this.notice.set(message || done);
          after?.();
        },
        error: (error: unknown) => this.errors.set([error instanceof Error ? error.message : messageOf(error)]),
      });
  }

  private doctorId(): string {
    return this.auth.session()?.doctor?.userId ?? '';
  }

  private doctorName(): string {
    return this.auth.session()?.user.fullName ?? '';
  }

  private hospitalId(): string {
    return this.auth.session()?.doctor?.hospitalId ?? '';
  }
}

function clockFrom(value: string): ClockTime {
  const match = /^(\d{2}):(\d{2})/.exec(value);
  if (!match) return emptyTime();
  const hour24 = Number(match[1]);
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour = hour24 % 12 || 12;
  return { hour: String(hour).padStart(2, '0'), minute: match[2], period };
}
