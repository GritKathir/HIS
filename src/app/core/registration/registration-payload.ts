import { encryptText } from '../auth/hospital-cipher';

export interface RegistrationDraft {
  salutationId: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  age: number;
  dob: string;
  mobile: string;
  panOrAadhaar: string;
  whatsapp: string;
  email: string;
  emergency1Name: string;
  emergency1Number: string;
  emergency1RelationId: string;
  emergency2Name: string;
  emergency2Number: string;
  emergency2RelationId: string;
  address1: string;
  address2: string;
  locationId: string;
  cityId: string;
  stateId: string;
  countryId: string;
  zipcode: string;
  hospitalId: string;
  diagnosisCentreId: string;
  bloodGroup: string;
  languageId: string;
  referralId: string;
  passport: string;
  donateBlood: boolean;
  profileImage: string;
  idProof: string;
}

export interface RegistrationOutcome {
  patId: string;
  clientId: string;
  result: string;
  key: string;
  barcode: string;
  accepted: boolean;
}

export function registrationPayload(draft: RegistrationDraft): Record<string, unknown> {
  return {
    profile_image: draft.profileImage,
    salutation: draft.salutationId,
    first_name: secret(draft.firstName),
    middle_name: secret(draft.middleName),
    last_name: secret(draft.lastName),
    gender: secret(draft.gender),
    age: draft.age,
    dob: draft.dob,
    mobile: secret(draft.mobile),
    SSN_PAN_number: secret(draft.panOrAadhaar),
    whatsapp_number: secret(draft.whatsapp),
    emerg_contact1_name: draft.emergency1Name.trim(),
    emerg_contact1: secret(draft.emergency1Number),
    emerg_contact1_rel: draft.emergency1RelationId,
    emerg_contact2_name: draft.emergency2Name.trim(),
    emerg_contact2: secret(draft.emergency2Number),
    emerg_contact2_rel: draft.emergency2RelationId,
    email: secret(draft.email),
    address: [
      {
        address1: secret(draft.address1),
        address2: draft.address2.trim() ? secret(draft.address2) : null,
        location: draft.locationId,
        city: draft.cityId,
        state: draft.stateId,
        country: draft.countryId,
        zipcode: secret(draft.zipcode),
        type: 'pres',
        is_permanent: '1',
      },
    ],
    hptl_clinic_id: draft.hospitalId,
    country: 'IN',
    id_proof: draft.idProof,
    rep: true,
    diag_centre_id: draft.diagnosisCentreId,
    blood_group: draft.bloodGroup,
    language: draft.languageId,
    ref_source: draft.referralId,
    abha_number: '',
    abha_status: '',
    passport: secret(draft.passport),
    blood_donation: draft.donateBlood ? 1 : 0,
  };
}

export function registrationOutcome(payload: unknown): RegistrationOutcome {
  const row = payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
  const key = text(row['key']);
  const patId = text(row['pat_id']);
  return {
    patId,
    clientId: text(row['client_id']),
    result: text(row['result']) || 'The hospital did not register this patient.',
    key,
    barcode: text(row['barcode']),
    accepted: key === '1' && patId.length > 0,
  };
}

function secret(value: string): string {
  const trimmed = value.trim();
  return trimmed ? encryptText(trimmed) : '';
}

function text(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return '';
}
