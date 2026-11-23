import type {
  AdmissionRecord,
  AssessmentRecord,
  BedSlot,
  ClinicalDocument,
  ClinicAppointment,
  ClinicalPatient,
  DoctorVisit,
  FluidEntry,
  GlucoseReading,
  MedicineRow,
  OtherService,
  PrescriptionRecord,
} from './clinical.model';
import { emptyTime, emptyVitals } from './clinical.model';
import { nextIp, nextMr, plainText, registrationErrors, vitalErrors } from './clinical.rules';

export interface RegistrySnapshot {
  nextNumber: number;
  nextIpNumber: number;
  patients: ClinicalPatient[];
  assessments: AssessmentRecord[];
  prescriptions: PrescriptionRecord[];
  admissions: AdmissionRecord[];
  beds: BedSlot[];
  appointments: ClinicAppointment[];
}

const STORAGE_KEY = 'harvis.clinical.v1';

export class ClinicalRegistry {
  nextNumber = 21;
  nextIpNumber = 3;
  patients: ClinicalPatient[] = [];
  assessments: AssessmentRecord[] = [];
  prescriptions: PrescriptionRecord[] = [];
  admissions: AdmissionRecord[] = [];
  beds: BedSlot[] = [];
  appointments: ClinicAppointment[] = [];

  constructor(private readonly storage: Storage | null = null) {
    if (!this.restore()) {
      this.seed();
    }
  }

  register(
    patient: ClinicalPatient,
    prefix = 'SSH',
    today = new Date(),
    assignedMr = '',
  ): { mrNo: string } | { errors: string[] } {
    const errors = registrationErrors(patient, today);
    if (errors.length) return { errors };
    const mrNo = assignedMr.trim() || nextMr(this.nextNumber, prefix);
    if (!assignedMr.trim()) this.nextNumber += 1;
    this.patients.unshift({ ...patient, mrNo, age: patient.age });
    this.persist();
    return { mrNo };
  }

  saveAssessment(record: AssessmentRecord): { errors: string[] } | { ok: true } {
    const errors = [...vitalErrors(record.vitals)];
    if (!plainText(record.complaints)) errors.push('Complaints are required.');
    if (record.visitType === 'in-patient') {
      if (!record.ward) errors.push('Choose a ward.');
      if (!record.bed) errors.push('Choose a free bed.');
      if (record.bed && !this.freeBeds(record.ward, record.mrNo).includes(record.bed)) {
        errors.push('That bed is not free.');
      }
    }
    if ((record.referral || record.assign) && !record.assignedDoctor) {
      errors.push('Choose the doctor to assign or refer.');
    }
    if (errors.length) return { errors };
    this.assessments = this.assessments.filter((item) => item.mrNo !== record.mrNo);
    this.assessments.unshift(record);
    if (record.visitType === 'in-patient') {
      this.occupy(record.mrNo, record.ward, record.bed, record.complaints);
    }
    this.persist();
    return { ok: true };
  }

  savePrescription(record: PrescriptionRecord): { errors: string[] } | { id: string } {
    const errors = [...vitalErrors(record.vitals)];
    if (!plainText(record.diagnosis)) errors.push('Diagnosis is required.');
    if (record.nextVisit && record.nextVisit < record.date.slice(0, 10)) {
      errors.push('Next visit must be today or later.');
    }
    if (errors.length) return { errors };
    this.prescriptions = [record, ...this.prescriptions.filter((item) => item.id !== record.id)];
    this.persist();
    return { id: record.id };
  }

  updateAdmission(record: AdmissionRecord): { errors: string[] } | { ok: true } {
    const errors = [...vitalErrors(record.vitals)];
    if (
      record.bed &&
      !this.freeBeds(record.ward, record.mrNo).includes(record.bed) &&
      this.admission(record.mrNo)?.bed !== record.bed
    ) {
      errors.push('That bed is not free.');
    }
    if (record.surgeryRequired === 'Yes' && !record.surgery.trim()) errors.push('Enter the surgery.');
    if (errors.length) return { errors };
    this.release(record.mrNo);
    const slot = this.beds.find((bed) => bed.ward === record.ward && bed.bed === record.bed);
    if (slot) slot.mrNo = record.mrNo;
    this.admissions = this.admissions.filter((item) => item.mrNo !== record.mrNo);
    this.admissions.unshift(record);
    this.persist();
    return { ok: true };
  }

  discharge(
    mrNo: string,
    date: string,
    time: AdmissionRecord['dischargeTime'],
    reason: string,
  ): { errors: string[] } | { ok: true } {
    const admission = this.admission(mrNo);
    if (!admission) return { errors: ['This patient is not admitted.'] };
    const errors: string[] = [];
    if (!date) errors.push('Discharge date is required.');
    if (!reason) errors.push('Discharge reason is required.');
    if (date && date < admission.admittedAt.slice(0, 10)) errors.push('Discharge date cannot be before admission.');
    if (errors.length) return { errors };
    admission.dischargeDate = date;
    admission.dischargeTime = time;
    admission.dischargeReason = reason;
    admission.discharged = true;
    this.release(mrNo);
    this.persist();
    return { ok: true };
  }

  markConsent(mrNo: string): void {
    const admission = this.admission(mrNo);
    if (!admission) return;
    admission.consentAt = new Date().toISOString();
    this.persist();
  }

  addDocument(mrNo: string, document: ClinicalDocument): { errors: string[] } | { ok: true } {
    const errors: string[] = [];
    if (!document.reportType) errors.push('Report type is required.');
    if (!document.reportName.trim()) errors.push('Report name is required.');
    if (!document.documentDate) errors.push('Document date is required.');
    if (errors.length) return { errors };
    const admission = this.admission(mrNo);
    if (!admission) return { errors: ['Admit the patient before uploading a report.'] };
    admission.documents.unshift(document);
    this.persist();
    return { ok: true };
  }

  freeBeds(ward: string, exceptMr = ''): string[] {
    return this.beds
      .filter((bed) => bed.ward === ward && (bed.mrNo === null || bed.mrNo === exceptMr))
      .map((bed) => bed.bed);
  }

  assessment(mrNo: string): AssessmentRecord | null {
    return this.assessments.find((item) => item.mrNo === mrNo) ?? null;
  }

  admission(mrNo: string): AdmissionRecord | null {
    return this.admissions.find((item) => item.mrNo === mrNo) ?? null;
  }

  patient(mrNo: string): ClinicalPatient | null {
    return this.patients.find((item) => item.mrNo === mrNo) ?? null;
  }

  prescriptionsFor(mrNo: string): PrescriptionRecord[] {
    return this.prescriptions.filter((item) => item.mrNo === mrNo);
  }

  inpatients(): AdmissionRecord[] {
    return this.admissions.filter((item) => !item.discharged);
  }

  private occupy(mrNo: string, ward: string, bed: string, complaints: string): void {
    const existing = this.admission(mrNo);
    this.release(mrNo);
    const slot = this.beds.find((item) => item.ward === ward && item.bed === bed);
    if (slot) slot.mrNo = mrNo;
    const patient = this.patient(mrNo);
    const record: AdmissionRecord = existing ?? {
      mrNo,
      ipNo: nextIp(this.nextIpNumber++),
      speciality: patient?.speciality ?? 'General medicine',
      doctor: patient?.doctor ?? 'Ananya Rao',
      consultant: '',
      ward,
      bed,
      floor: slot?.floor ?? '',
      admittedAt: new Date().toISOString(),
      admissionReason: plainText(complaints),
      surgeryRequired: 'No',
      surgery: '',
      surgeryDate: '',
      surgeryTime: emptyTime(),
      surgeon: '',
      surgeryProcedure: '',
      anaesthetist: '',
      anaesthesiaType: '',
      anaesthesiaProcedure: '',
      otherFindings: '',
      sideEffects: '',
      medicines: [],
      chiefComplaints: complaints,
      presentIllness: '',
      pastMedical: '',
      investigation: '',
      generalExamination: '',
      localExamination: '',
      dietRegime: '',
      provisionalDiagnosis: '',
      smoking: 'Never',
      alcohol: 'Never',
      preHospitalization: 'Home',
      allergies: false,
      allergyNote: '',
      pain: null,
      vitals: emptyVitals(),
      systems: defaultSystems(),
      visits: [],
      services: [],
      glucose: [],
      nursingNotes: [],
      fluids: [],
      documents: [],
      consentAt: '',
      dischargeDate: '',
      dischargeTime: emptyTime(),
      dischargeReason: '',
      discharged: false,
    };
    record.ward = ward;
    record.bed = bed;
    record.floor = slot?.floor ?? record.floor;
    record.discharged = false;
    if (!existing) record.chiefComplaints = complaints;
    this.admissions = [record, ...this.admissions.filter((item) => item.mrNo !== mrNo)];
  }

  private release(mrNo: string): void {
    for (const bed of this.beds) {
      if (bed.mrNo === mrNo) bed.mrNo = null;
    }
  }

  private persist(): void {
    this.storage?.setItem(
      STORAGE_KEY,
      JSON.stringify({
        nextNumber: this.nextNumber,
        nextIpNumber: this.nextIpNumber,
        patients: this.patients,
        assessments: this.assessments,
        prescriptions: this.prescriptions,
        admissions: this.admissions,
        beds: this.beds,
        appointments: this.appointments,
      } satisfies RegistrySnapshot),
    );
  }

  private restore(): boolean {
    const raw = this.storage?.getItem(STORAGE_KEY);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw) as RegistrySnapshot;
      this.nextNumber = data.nextNumber;
      this.nextIpNumber = data.nextIpNumber;
      this.patients = data.patients;
      this.assessments = data.assessments;
      this.prescriptions = data.prescriptions;
      this.admissions = data.admissions;
      this.beds = data.beds;
      this.appointments = data.appointments ?? [];
      return true;
    } catch {
      return false;
    }
  }

  private seed(): void {
    this.beds = [
      { ward: 'General', floor: 'Ground', bed: 'G-01', mrNo: null },
      { ward: 'General', floor: 'Ground', bed: 'G-02', mrNo: 'SSH000017' },
      { ward: 'ICU', floor: 'ICU', bed: 'ICU-01', mrNo: 'SSH000019' },
      { ward: 'ICU', floor: 'ICU', bed: 'ICU-02', mrNo: null },
      { ward: 'Private', floor: 'First', bed: 'P-01', mrNo: null },
      { ward: 'Maternity', floor: 'Second', bed: 'M-01', mrNo: null },
    ];
    this.patients = [meera(), joseph(), fatima(), ravi()];
    this.admissions = [meeraAdmission(), fatimaAdmission()];
    this.assessments = [meeraAssessment()];
    this.prescriptions = [meeraRx()];
    this.appointments = [
      {
        id: 'apt-seed',
        mrNo: 'SSH000017',
        date: '2026-11-23',
        visitKind: 'follow-up',
        source: 'walk-in',
        department: 'Cardiology',
        doctor: 'Ananya Rao',
        purpose: 'Review potassium',
        complaints: 'Breathlessness',
        referral: 'Walk-in',
        token: 'Token',
        status: 'visited',
      },
    ];
  }

  saveAppointment(item: ClinicAppointment): void {
    this.appointments = [item, ...this.appointments.filter((row) => row.id !== item.id)];
    this.persist();
  }
}

function defaultSystems(): AdmissionRecord['systems'] {
  return [
    { name: 'CVS', finding: 'S1, S2' },
    { name: 'RS', finding: 'NVBS, bilateral' },
    { name: 'Abdomen', finding: 'Soft, no tenderness' },
    { name: 'CNS', finding: 'NFND' },
  ];
}

function basePatient(
  partial: Partial<ClinicalPatient> &
    Pick<ClinicalPatient, 'mrNo' | 'firstName' | 'lastName' | 'gender' | 'dob' | 'age' | 'mobile'>,
): ClinicalPatient {
  return {
    photo: '',
    salutation: partial.gender === 'Female' ? 'Ms' : 'Mr',
    middleName: '',
    email: '',
    aadhaar: '',
    whatsapp: '',
    passport: '',
    emergency: [
      { relation: '', name: '', number: '' },
      { relation: '', name: '', number: '' },
    ],
    bloodGroup: '',
    language: 'Kannada',
    donateBlood: false,
    idProofName: '',
    idProofData: '',
    address1: 'NA',
    address2: '',
    zipcode: '560001',
    location: 'Bengaluru',
    district: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    referralChannel: 'Walk-in',
    doctor: 'Ananya Rao',
    speciality: 'General medicine',
    occupation: '',
    caretaker: '',
    mlc: false,
    modeOfPayment: 'Cash',
    ...partial,
  };
}

function meera(): ClinicalPatient {
  return basePatient({
    mrNo: 'SSH000017',
    salutation: 'Ms',
    firstName: 'Meera',
    lastName: 'Iyer',
    gender: 'Female',
    dob: '1972-04-12',
    age: 54,
    mobile: '9845011122',
    caretaker: 'Arun Iyer',
    occupation: 'Teacher',
  });
}

function joseph(): ClinicalPatient {
  return basePatient({
    mrNo: 'SSH000018',
    firstName: 'Joseph',
    lastName: 'Mathew',
    gender: 'Male',
    dob: '1988-01-03',
    age: 38,
    mobile: '9845022233',
  });
}

function fatima(): ClinicalPatient {
  return basePatient({
    mrNo: 'SSH000019',
    salutation: 'Mrs',
    firstName: 'Fatima',
    lastName: 'Khan',
    gender: 'Female',
    dob: '1995-09-19',
    age: 31,
    mobile: '9845033344',
    speciality: 'General medicine',
  });
}

function ravi(): ClinicalPatient {
  return basePatient({
    mrNo: 'SSH000020',
    firstName: 'Ravi',
    lastName: 'Menon',
    gender: 'Male',
    dob: '1964-11-02',
    age: 62,
    mobile: '9845044455',
  });
}

function meeraAdmission(): AdmissionRecord {
  return {
    mrNo: 'SSH000017',
    ipNo: 'IP000001',
    speciality: 'General medicine',
    doctor: 'Ananya Rao',
    consultant: 'Karthik Menon',
    ward: 'General',
    bed: 'G-02',
    floor: 'Ground',
    admittedAt: '2026-11-23T06:30:00.000Z',
    admissionReason: 'Hyperkalemia',
    surgeryRequired: 'No',
    surgery: '',
    surgeryDate: '',
    surgeryTime: emptyTime(),
    surgeon: '',
    surgeryProcedure: '',
    anaesthetist: '',
    anaesthesiaType: '',
    anaesthesiaProcedure: '',
    otherFindings: '',
    sideEffects: '',
    medicines: [],
    chiefComplaints: 'Potassium 6.1. Repeat lab is due this hour.',
    presentIllness: '',
    pastMedical: '',
    investigation: '',
    generalExamination: '',
    localExamination: '',
    dietRegime: '',
    provisionalDiagnosis: 'Hyperkalemia',
    smoking: 'Never',
    alcohol: 'Never',
    preHospitalization: 'Home',
    allergies: false,
    allergyNote: '',
    pain: 2,
    vitals: { ...emptyVitals(), systolic: 128, diastolic: 76, pr: 88, tempF: 98.6, spo2: 97 },
    systems: defaultSystems(),
    visits: [] as DoctorVisit[],
    services: [] as OtherService[],
    glucose: [] as GlucoseReading[],
    nursingNotes: [{ id: 'n1', date: '23-11-2026', name: 'Ward nurse', notes: 'Repeat potassium drawn.' }],
    fluids: [] as FluidEntry[],
    documents: [],
    consentAt: '',
    dischargeDate: '',
    dischargeTime: emptyTime(),
    dischargeReason: '',
    discharged: false,
  };
}

function fatimaAdmission(): AdmissionRecord {
  const copy = structuredClone(meeraAdmission());
  copy.mrNo = 'SSH000019';
  copy.ipNo = 'IP000002';
  copy.ward = 'ICU';
  copy.bed = 'ICU-01';
  copy.floor = 'ICU';
  copy.chiefComplaints = 'Breathlessness since morning.';
  copy.admissionReason = 'Breathlessness';
  copy.provisionalDiagnosis = '';
  copy.nursingNotes = [];
  return copy;
}

function meeraAssessment(): AssessmentRecord {
  return {
    mrNo: 'SSH000017',
    visitType: 'in-patient',
    complaints: '<p>Potassium 6.1. Repeat lab is due this hour.</p>',
    pastMedical: '',
    pastSurgical: '',
    pastInvestigations: '',
    pain: 2,
    comorbidities: ['Hypertension'],
    bowel: '',
    bladder: '',
    sleep: '',
    alcohol: false,
    smoking: false,
    gutka: false,
    exercise: false,
    diet: '',
    generalExamination: '',
    allergies: false,
    allergyNote: '',
    maritalStatus: 'Married',
    marriageDuration: '2Y',
    occupation: 'Homemaker',
    husbandName: 'Ravi',
    husbandAge: '40',
    husbandOccupation: 'Driver',
    maleConcerns: '',
    femaleConcerns: '',
    relationship: 'Good',
    menses: 'Regular',
    lastMenstrualPeriod: '',
    cycleFrequency: '',
    maleDiagnosis: '',
    femaleDiagnosis: '',
    followUp: '',
    visitPurpose: 'Review',
    investigationsNote: 'Repeat potassium this hour.',
    vitals: { ...emptyVitals(), systolic: 128, diastolic: 76, pr: 88, tempF: 98.6, spo2: 97 },
    systems: defaultSystems(),
    localExamination: '',
    provisionalDiagnosis: '<p>Hyperkalemia</p>',
    lineOfManagement: '',
    others: '',
    referral: false,
    assign: false,
    specialization: '',
    assignedDoctor: '',
    investigations: true,
    medicalPrescription: false,
    ward: 'General',
    bed: 'G-02',
    savedAt: '2026-11-23T06:40:00.000Z',
  };
}

function meeraRx(): PrescriptionRecord {
  const medicine: MedicineRow = {
    id: 'm1',
    type: 'Tablet',
    flags: '',
    name: 'Pantoprazole 40 mg',
    duration: 5,
    durationUnit: 'day(s)',
    intake: 'Before food',
    min: 0,
    route: 'Oral',
    session: 'Once a day',
    morning: 1,
    afternoon: 0,
    evening: 0,
    night: 0,
    note: '',
  };
  return {
    id: 'rx-meera',
    mrNo: 'SSH000017',
    visitId: 'V000017',
    date: '2026-11-23',
    doctor: 'Ananya Rao',
    speciality: 'General medicine',
    diagnosis: '<p>Hyperkalemia</p>',
    complaints: '<p>Potassium 6.1. Repeat lab is due this hour.</p>',
    instructions: '',
    icdCode: 'E87.5',
    icdDescription: 'Hyperkalemia',
    days: 1,
    nextVisit: '',
    testForNextVisit: false,
    labTests: ['Serum electrolytes'],
    radiologyTests: [],
    packages: [],
    vitals: emptyVitals(),
    cvs: 'S1, S2',
    abdomen: 'Soft',
    rxOption: '',
    noMedicines: false,
    medicines: [medicine],
    pharmacy: '',
    pharmacyAddress: '',
  };
}
