export interface EmergencyContact {
  relation: string;
  name: string;
  number: string;
}

export interface ClinicalPatient {
  mrNo: string;
  photo: string;
  salutation: string;
  firstName: string;
  middleName: string;
  lastName: string;
  dob: string;
  age: number;
  gender: string;
  mobile: string;
  email: string;
  aadhaar: string;
  whatsapp: string;
  passport: string;
  emergency: [EmergencyContact, EmergencyContact];
  bloodGroup: string;
  language: string;
  donateBlood: boolean;
  idProofName: string;
  idProofData: string;
  address1: string;
  address2: string;
  zipcode: string;
  location: string;
  district: string;
  state: string;
  country: string;
  referralChannel: string;
  doctor: string;
  speciality: string;
  occupation: string;
  caretaker: string;
  mlc: boolean;
  modeOfPayment: string;
}

export interface Vitals {
  height: number | null;
  heightUnit: 'cms' | 'ft';
  weight: number | null;
  weightUnit: 'kgs' | 'lbs';
  bmi: number | null;
  bmr: number | null;
  tempF: number | null;
  systolic: number | null;
  diastolic: number | null;
  pr: number | null;
  rr: number | null;
  spo2: number | null;
  cbg: number | null;
}

export interface SystemFinding {
  name: string;
  finding: string;
}

export interface AssessmentRecord {
  mrNo: string;
  visitType: 'out-patient' | 'in-patient';
  complaints: string;
  pastMedical: string;
  pastSurgical: string;
  pastInvestigations: string;
  pain: number | null;
  comorbidities: string[];
  bowel: string;
  bladder: string;
  sleep: string;
  alcohol: boolean;
  smoking: boolean;
  gutka: boolean;
  exercise: boolean;
  diet: string;
  generalExamination: string;
  allergies: boolean;
  allergyNote: string;
  maritalStatus: string;
  marriageDuration: string;
  occupation: string;
  husbandName: string;
  husbandAge: string;
  husbandOccupation: string;
  maleConcerns: string;
  femaleConcerns: string;
  relationship: string;
  menses: string;
  lastMenstrualPeriod: string;
  cycleFrequency: string;
  maleDiagnosis: string;
  femaleDiagnosis: string;
  followUp: string;
  visitPurpose: string;
  investigationsNote: string;
  vitals: Vitals;
  systems: SystemFinding[];
  localExamination: string;
  provisionalDiagnosis: string;
  lineOfManagement: string;
  others: string;
  referral: boolean;
  assign: boolean;
  specialization: string;
  assignedDoctor: string;
  investigations: boolean;
  medicalPrescription: boolean;
  ward: string;
  bed: string;
  savedAt: string;
}

export interface MedicineRow {
  id: string;
  type: string;
  flags: string;
  name: string;
  duration: number | null;
  durationUnit: string;
  intake: string;
  min: number | null;
  route: string;
  session: string;
  morning: number | null;
  afternoon: number | null;
  evening: number | null;
  night: number | null;
  note: string;
}

export interface PrescriptionRecord {
  id: string;
  mrNo: string;
  visitId: string;
  date: string;
  doctor: string;
  speciality: string;
  diagnosis: string;
  complaints: string;
  instructions: string;
  icdCode: string;
  icdDescription: string;
  days: number | null;
  nextVisit: string;
  testForNextVisit: boolean;
  labTests: string[];
  radiologyTests: string[];
  packages: string[];
  vitals: Vitals;
  cvs: string;
  abdomen: string;
  rxOption: '' | 'auto' | 'refill' | 'previous' | 'preferred';
  noMedicines: boolean;
  medicines: MedicineRow[];
  pharmacy: string;
  pharmacyAddress: string;
}

export interface ClockTime {
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
}

export interface DoctorVisit {
  id: string;
  doctor: string;
  date: string;
  time: string;
  billable: boolean;
  observations: string;
}

export interface OtherService {
  id: string;
  charge: string;
  createdAt: string;
  start: string;
  end: string;
  quantity: number;
}

export interface GlucoseReading {
  id: string;
  type: string;
  fasting: number;
  at: string;
}

export interface NursingNote {
  id: string;
  date: string;
  name: string;
  notes: string;
}

export interface FluidEntry {
  id: string;
  time: string;
  direction: 'Input' | 'Output';
  fluidType: string;
  fluid: string;
  amount: number;
}

export interface ClinicAppointment {
  id: string;
  mrNo: string;
  date: string;
  visitKind: 'new' | 'follow-up';
  source: 'walk-in' | 'telephone' | 'hotline';
  department: string;
  doctor: string;
  purpose: string;
  complaints: string;
  referral: string;
  token: string;
  status: 'booked' | 'visited' | 'missed';
}

export interface ClinicalDocument {
  id: string;
  reportType: string;
  reportName: string;
  disease: string;
  documentDate: string;
  fileName: string;
  dataUrl: string;
}

export interface AdmissionRecord {
  mrNo: string;
  ipNo: string;
  speciality: string;
  doctor: string;
  consultant: string;
  ward: string;
  bed: string;
  floor: string;
  admittedAt: string;
  admissionReason: string;
  surgeryRequired: 'Yes' | 'No';
  surgery: string;
  surgeryDate: string;
  surgeryTime: ClockTime;
  surgeon: string;
  surgeryProcedure: string;
  anaesthetist: string;
  anaesthesiaType: string;
  anaesthesiaProcedure: string;
  otherFindings: string;
  sideEffects: string;
  medicines: MedicineRow[];
  chiefComplaints: string;
  presentIllness: string;
  pastMedical: string;
  investigation: string;
  generalExamination: string;
  localExamination: string;
  dietRegime: string;
  provisionalDiagnosis: string;
  smoking: string;
  alcohol: string;
  preHospitalization: string;
  allergies: boolean;
  allergyNote: string;
  pain: number | null;
  vitals: Vitals;
  systems: SystemFinding[];
  visits: DoctorVisit[];
  services: OtherService[];
  glucose: GlucoseReading[];
  nursingNotes: NursingNote[];
  fluids: FluidEntry[];
  documents: ClinicalDocument[];
  consentAt: string;
  dischargeDate: string;
  dischargeTime: ClockTime;
  dischargeReason: string;
  discharged: boolean;
}

export interface BedSlot {
  ward: string;
  floor: string;
  bed: string;
  mrNo: string | null;
}

export function fullName(
  patient: Pick<ClinicalPatient, 'salutation' | 'firstName' | 'middleName' | 'lastName'>,
): string {
  return [patient.salutation, patient.firstName, patient.middleName, patient.lastName].filter(Boolean).join(' ');
}

export function addressLine(
  patient: Pick<ClinicalPatient, 'address1' | 'address2' | 'location' | 'district' | 'state'>,
): string {
  return [patient.address1, patient.address2, patient.location, patient.district, patient.state]
    .filter((part) => part && part !== 'NA')
    .join(', ');
}

export function emptyVitals(): Vitals {
  return {
    height: null,
    heightUnit: 'cms',
    weight: null,
    weightUnit: 'kgs',
    bmi: null,
    bmr: null,
    tempF: null,
    systolic: null,
    diastolic: null,
    pr: null,
    rr: null,
    spo2: null,
    cbg: null,
  };
}

export function emptyTime(): ClockTime {
  return { hour: '08', minute: '00', period: 'AM' };
}
