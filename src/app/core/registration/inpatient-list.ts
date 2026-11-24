import { displaySecret } from '../auth/hospital-cipher';

export interface InpatientListRequest {
  doc_reg_id: string;
  hptl_clinic_id: string;
  country: 'IN';
  imei: string;
  type: 'doctor';
  inpat_type: string;
  floor: string;
}

export interface HospitalInpatient {
  mrNo: string;
  name: string;
  age: string;
  gender: string;
  mobile: string;
  address1: string;
  address2: string;
  zipcode: string;
  ipNo: string;
  speciality: string;
  ward: string;
  wardId: string;
  bed: string;
  doctor: string;
  floor: string;
  admittedAt: string;
  inpatientId: string;
  clientRegId: string;
  relationId: string;
  appId: string;
  cipherFirst: string;
  cipherMiddle: string;
  cipherLast: string;
  cipherMobile: string;
}

export interface InpatientBoard {
  floors: string[];
  patients: HospitalInpatient[];
}

const LIST_KEYS = ['inpat_list', 'inpatients', 'patient_list', 'pat_details', 'pat_list', 'patients', 'data'];

export function inpatientBoard(payload: unknown): InpatientBoard {
  const floors =
    payload && typeof payload === 'object' && Array.isArray((payload as { floors?: unknown }).floors)
      ? (payload as { floors: unknown[] }).floors
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter(Boolean)
      : [];
  return { floors, patients: inpatientsFromPayload(payload) };
}

export function inpatientsFromPayload(payload: unknown): HospitalInpatient[] {
  return patientRows(payload)
    .map(toInpatient)
    .filter((row) => row.mrNo.length > 0 || row.name.length > 0);
}

function patientRows(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return objects(payload);
  }
  if (!payload || typeof payload !== 'object') {
    return [];
  }
  const record = payload as Record<string, unknown>;
  for (const key of LIST_KEYS) {
    if (Array.isArray(record[key])) {
      return objects(record[key]);
    }
  }
  for (const value of Object.values(record)) {
    if (Array.isArray(value)) {
      return objects(value);
    }
  }
  return [];
}

function objects(value: unknown[]): Record<string, unknown>[] {
  return value.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object' && !Array.isArray(row));
}

function toInpatient(row: Record<string, unknown>): HospitalInpatient {
  const first = field(row, ['first_name', 'fname']);
  const middle = field(row, ['middle_name', 'mname']);
  const last = field(row, ['last_name', 'lname']);
  const joined = [first, middle, last].filter(Boolean).join(' ');
  return {
    mrNo: field(row, ['patient_id', 'pat_id', 'mr_no', 'mrn', 'mrno', 'uhid']),
    name: joined || field(row, ['pat_name', 'patient_name', 'name', 'client_name']),
    age: field(row, ['age']),
    gender: field(row, ['gender', 'sex']),
    mobile: field(row, ['mobile']),
    address1: field(row, ['address1']),
    address2: field(row, ['address2']),
    zipcode: field(row, ['zipcode']),
    ipNo: field(row, ['hosp_inp_id', 'ip_no', 'ipno', 'inpat_no']),
    speciality: field(row, ['speciality', 'spec_name', 'spl_name', 'specialization']),
    ward: field(row, ['ward_name', 'ward', 'ward_desc']),
    wardId: raw(row, 'ward_id'),
    bed: field(row, ['bed_no', 'bed', 'bed_desc']),
    doctor: field(row, ['doc_name', 'doctor', 'doctor_name']),
    floor: field(row, ['floor', 'floor_desc', 'floor_name']),
    admittedAt: field(row, ['admission_date', 'admitted_at', 'doa', 'adm_date', 'admit_date']),
    inpatientId: raw(row, 'inpatient_id'),
    clientRegId: raw(row, 'client_reg_id'),
    relationId: raw(row, 'relation_id'),
    appId: raw(row, 'doc_app_id') || raw(row, 'app_id'),
    cipherFirst: raw(row, 'first_name'),
    cipherMiddle: raw(row, 'middle_name'),
    cipherLast: raw(row, 'last_name'),
    cipherMobile: raw(row, 'mobile'),
  };
}

function raw(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' ? value.trim() : '';
}

function field(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = row[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return String(value);
    }
    if (typeof value === 'string' && value.trim()) {
      return plain(value.trim());
    }
  }
  return '';
}

function plain(value: string): string {
  return displaySecret(value);
}
