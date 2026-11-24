import { decryptText } from '../auth/hospital-cipher';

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
  ipNo: string;
  speciality: string;
  ward: string;
  bed: string;
  doctor: string;
  floor: string;
  admittedAt: string;
}

const LIST_KEYS = ['inpat_list', 'inpatients', 'patient_list', 'pat_details', 'pat_list', 'patients', 'data'];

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
    mrNo: field(row, ['pat_id', 'mr_no', 'mrn', 'mrno', 'patient_id', 'uhid']),
    name: joined || field(row, ['pat_name', 'patient_name', 'name', 'client_name']),
    age: field(row, ['age']),
    gender: field(row, ['gender', 'sex']),
    ipNo: field(row, ['ip_no', 'ipno', 'inpat_no']),
    speciality: field(row, ['speciality', 'spec_name', 'spl_name', 'specialization']),
    ward: field(row, ['ward', 'ward_desc', 'ward_name']),
    bed: field(row, ['bed', 'bed_no', 'bed_desc']),
    doctor: field(row, ['doctor', 'doc_name', 'doctor_name']),
    floor: field(row, ['floor', 'floor_desc', 'floor_name']),
    admittedAt: field(row, ['admitted_at', 'doa', 'adm_date', 'admission_date', 'admit_date']),
  };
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
  if (!/^[A-Za-z0-9+/]+=*$/.test(value) || value.length < 16) {
    return value;
  }
  const decoded = decryptText(value).trim();
  return decoded && /^[\u0020-\u007e]+$/.test(decoded) ? decoded : value;
}
