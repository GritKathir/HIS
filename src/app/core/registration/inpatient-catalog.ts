import { decryptText } from '../auth/hospital-cipher';

export interface CatalogOption {
  id: string;
  label: string;
  extra?: string;
}

export interface InpatientDetail {
  clientRegId: string;
  mrNo: string;
  lifeStyleId: string;
  inpatientId: string;
  admissionId: string;
  appId: string;
  salutation: string;
  firstName: string;
  middleName: string;
  lastName: string;
  cipherFirst: string;
  cipherMiddle: string;
  cipherLast: string;
  gender: string;
  age: string;
  mobile: string;
  wardId: string;
  wardName: string;
  bed: string;
  address1: string;
  address2: string;
  location: string;
  city: string;
  state: string;
  zipcode: string;
  doctorId: string;
  doctorName: string;
  specialityId: string;
  admissionDate: string;
  admissionTime: string;
  mlc: string;
  surgeryRequired: string;
  surgeryDate: string;
  surgeryTime: string;
  surgeryId: string;
  surgeryName: string;
  surgeonId: string;
  surgeonName: string;
  anaesthetistId: string;
  anaesthetistName: string;
  approvedAmount: string;
  medicines: MedicineLine[];
  visits: VisitLine[];
  charges: ChargeLine[];
  notes: NoteLine[];
  fluids: FluidLine[];
}

export interface MedicineLine {
  name: string;
  productId: string;
  morning: string;
  afternoon: string;
  evening: string;
  night: string;
  intakeId: string;
  intake: string;
}

export interface VisitLine {
  doctorId: string;
  name: string;
  date: string;
  time: string;
  billable: boolean;
  remarks: string;
}

export interface ChargeLine {
  id: string;
  label: string;
  start: string;
  end: string;
  quantity: string;
  date: string;
}

export interface NoteLine {
  id: string;
  notes: string;
  name: string;
  date: string;
  time: string;
}

export interface FluidLine {
  date: string;
  fluid: string;
  fluidType: string;
  fluidTypeLabel: string;
  direction: string;
  volume: string;
  time: string;
}

export function catalogOptions(
  payload: unknown,
  listKey: string,
  idKey: string,
  labelKey: string,
  extraKey = '',
): CatalogOption[] {
  return rows(payload, listKey)
    .map((row) => ({
      id: text(row[idKey]),
      label: text(row[labelKey]),
      extra: extraKey ? text(row[extraKey]) : '',
    }))
    .filter((item) => item.id && item.label);
}

export function doctorsFromPayload(payload: unknown): CatalogOption[] {
  return rows(payload, 'doctors')
    .map((row) => ({
      id: text(row['prov_id']),
      label: [plain(text(row['first_name'])), plain(text(row['last_name']))].filter(Boolean).join(' '),
    }))
    .filter((item) => item.id && item.label);
}

export function specialitiesFromPayload(payload: unknown): CatalogOption[] {
  return rows(payload, 'specializations')
    .map((row) => ({ id: text(row['spl_id']), label: text(row['spl_name']) }))
    .filter((item) => item.id && item.label);
}

export function medicinesFromPayload(payload: unknown): CatalogOption[] {
  return rows(payload, 'med_details')
    .map((row) => ({ id: text(row['med_id']), label: text(row['med_name']) }))
    .filter((item) => item.id && item.label);
}

export function inpatientDetail(payload: unknown): InpatientDetail {
  const row = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  return {
    clientRegId: text(row['client_reg_id']),
    mrNo: text(row['mrno']),
    lifeStyleId: text(row['life_style_id']),
    inpatientId: text(row['inpatient_id']) || text(row['inpat_id']),
    admissionId: text(row['admission_id']),
    appId: text(row['app_id']),
    salutation: text(row['salutation_desc']),
    firstName: plain(text(row['first_name'])),
    middleName: plain(text(row['middle_name'])),
    lastName: plain(text(row['last_name'])),
    cipherFirst: text(row['first_name']),
    cipherMiddle: text(row['middle_name']),
    cipherLast: text(row['last_name']),
    gender: plain(text(row['gender'])),
    age: text(row['age']),
    mobile: plain(text(row['mobile'])),
    wardId: text(row['ward_id']),
    wardName: text(row['ward_name']),
    bed: text(row['bed_no']),
    address1: plain(text(row['address1'])),
    address2: plain(text(row['address2'])),
    location: text(row['location_desc']),
    city: text(row['city_desc']),
    state: text(row['state_desc']),
    zipcode: plain(text(row['zipcode'])),
    doctorId: text(row['doc_reg_id']),
    doctorName: [text(row['dr_first_name']), text(row['dr_last_name'])].filter(Boolean).join(' '),
    specialityId: text(row['spl_id']),
    admissionDate: text(row['admission_date']),
    admissionTime: text(row['admission_time']),
    mlc: text(row['mlc_type']),
    surgeryRequired: text(row['req_surgery']) || 'No',
    surgeryDate: text(row['surgery_date']),
    surgeryTime: text(row['surgery_time']),
    surgeryId: text(row['surgery_id']),
    surgeryName: text(row['surgery_desc']),
    surgeonId: text(row['surgeon']),
    surgeonName: text(row['surgeon_name']),
    anaesthetistId: text(row['anaest_doc']),
    anaesthetistName: text(row['anaesthetist_name']),
    approvedAmount: text(row['approved_amount']) || '0',
    medicines: rows(row, 'med_history').map((item) => ({
      name: text(item['product_name']),
      productId: text(item['product_id']),
      morning: text(item['morning']),
      afternoon: text(item['afternoon']),
      evening: text(item['evening']),
      night: text(item['night']),
      intakeId: text(item['intake']),
      intake: text(item['time_duration']),
    })),
    visits: rows(row, 'doctor_visits').map((item) => ({
      doctorId: text(item['doc_reg_id']),
      name: [text(item['first_name']), text(item['last_name'])].filter(Boolean).join(' '),
      date: text(item['created_date']),
      time: text(item['created_time']).slice(0, 5),
      billable: text(item['is_billable']) === '1',
      remarks: text(item['remarks']),
    })),
    charges: rows(row, 'other_charges').map((item) => ({
      id: text(item['bill_charge_id']),
      label: text(item['charge_desc']),
      start: text(item['start_time']).slice(0, 5),
      end: text(item['end_time']).slice(0, 5),
      quantity: text(item['quantity']),
      date: text(item['created_date']),
    })),
    notes: rows(row, 'nursing_notes').map((item) => ({
      id: text(item['nursing_notes_id']),
      notes: text(item['nursing_notes']),
      name: [text(item['first_name']), text(item['last_name'])].filter(Boolean).join(' '),
      date: text(item['created_date']),
      time: text(item['created_time']).slice(0, 5),
    })),
    fluids: rows(row, 'fluid_inputs').flatMap((day) => {
      const date = text(day['date']);
      return [...objects(day['input']), ...objects(day['output'])].map((item) => ({
        date,
        fluid: text(item['fluid']),
        fluidType: text(item['fluid_type']),
        fluidTypeLabel: text(item['fluid_type_desc']),
        direction: text(item['input_output']),
        volume: text(item['volume']),
        time: text(item['created_time']).slice(0, 5),
      }));
    }),
  };
}

export function saveMessage(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return 'Saved.';
  const row = payload as Record<string, unknown>;
  const key = text(row['key']).toLowerCase();
  const message = text(row['result']) || text(row['message']) || 'Saved.';
  if (key === '0' || key === 'false') {
    throw new Error(message || 'The hospital did not save this record.');
  }
  return message;
}

function rows(payload: unknown, key: string): Record<string, unknown>[] {
  if (!payload || typeof payload !== 'object') return [];
  return objects((payload as Record<string, unknown>)[key]);
}

function objects(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object' && !Array.isArray(row))
    : [];
}

function text(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return typeof value === 'string' ? value.trim() : '';
}

function plain(value: string): string {
  if (!/^[A-Za-z0-9+/]+=*$/.test(value) || value.length < 16) return value;
  const decoded = decryptText(value).trim();
  return decoded && /^[\u0020-\u007e]+$/.test(decoded) ? decoded : value;
}
