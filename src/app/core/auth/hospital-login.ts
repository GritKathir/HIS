import { environment } from '../../../environments/environment';
import type { AuthSession, DoctorProfile } from '../models/session.model';
import type { StaffUser } from '../models/user.model';

export interface HospitalLoginBody {
  email: false;
  user: string;
  password: string;
  imei: string;
  country: 'IN';
  type: 'doctor';
  flag: 'web';
  user_type: 'userid';
}

interface HospitalLoginResponse {
  flag?: string | boolean;
  message?: string;
  user_id?: string;
  first_name?: string;
  last_name?: string;
  role?: string;
  profile_image?: string;
  licence_code?: string;
  session_time_out?: string;
  qualifications?: string[];
  specializations?: { spl_name?: string }[];
  voice_enabled?: string;
  is_doc_assessment?: string;
  is_doc_rx_req?: string;
  inpat_req?: string;
  diag_centre_name?: string;
  diag_centre_id?: string | number;
  diagnosis_centre_id?: string | number;
  pharmacies?: { pharmacy_name?: string; pharmacy_id?: string | number; pharma_id?: string | number }[];
  diag_centres?: { diag_centre_id?: string | number; diag_centre_name?: string }[];
  hospitals?: {
    hptl_clinic_id?: string | number;
    hptl_name?: string;
    pat_ident_prefix?: string;
    pharma_name?: string;
    diag_centre_name?: string;
    diag_centre_id?: string | number;
    diagnosis_centre_id?: string | number;
  }[];
  both_modules?: {
    module_id?: string;
    description?: string;
    create?: string;
    edit?: string;
    view?: string;
    delete?: string;
    print?: string;
  }[];
}

export function hospitalLoginBody(user: string, password: string): HospitalLoginBody {
  return {
    email: false,
    user: user.trim(),
    password,
    imei: '192.168.10.30',
    country: 'IN',
    type: 'doctor',
    flag: 'web',
    user_type: 'userid',
  };
}

export function sessionFromHospitalLogin(response: HospitalLoginResponse, userId: string): AuthSession {
  const flag = String(response.flag).toLowerCase();
  const accepted = flag === 'true' || flag === '1';
  if (!accepted || !response.user_id) {
    throw new Error(response.message || 'The user id or password is not recognized.');
  }

  const hospital = response.hospitals?.[0];
  const specialities = (response.specializations ?? []).map((item) => item.spl_name ?? '').filter(Boolean);
  const doctor: DoctorProfile = {
    userId: response.user_id,
    hospitalId: textId(hospital?.hptl_clinic_id),
    hospitalName: hospital?.hptl_name ?? '',
    mrPrefix: hospital?.pat_ident_prefix || 'SSH',
    specialities,
    qualifications: response.qualifications ?? [],
    pharmacyName: response.pharmacies?.[0]?.pharmacy_name || hospital?.pharma_name || '',
    pharmacyId:
      textId(response.pharmacies?.[0]?.pharmacy_id) ||
      textId(response.pharmacies?.[0]?.pharma_id) ||
      diagnosisCentreId(response),
    diagnosisCentre:
      response.diag_centre_name || hospital?.diag_centre_name || response.diag_centres?.[0]?.diag_centre_name || '',
    diagnosisCentreId: diagnosisCentreId(response),
    voiceEnabled: response.voice_enabled !== '0',
    canAssess: response.is_doc_assessment !== '0',
    canPrescribe: response.is_doc_rx_req !== '0',
    canAdmit: response.inpat_req !== '0',
    modules: (response.both_modules ?? [])
      .filter((item) => item.view === '1')
      .map((item) => ({
        id: item.module_id ?? '',
        description: item.description ?? '',
        create: item.create === '1',
        edit: item.edit === '1',
        view: true,
        delete: item.delete === '1',
        print: item.print === '1',
      })),
  };
  const user: StaffUser = {
    id: response.user_id,
    fullName: [response.first_name, response.last_name].filter(Boolean).join(' '),
    email: userId.trim(),
    role: response.role ?? 'Doctor',
    department: specialities[0] ?? '',
    employeeId: response.licence_code ?? response.user_id,
    phone: '',
    avatarUrl: usablePhoto(response.profile_image),
    hospitalName: doctor.hospitalName,
    qualifications: doctor.qualifications,
  };
  const minutes = Number(response.session_time_out);
  const lifetime = Number.isFinite(minutes) && minutes > 0 ? minutes : 30;

  return {
    accessToken: `local-${response.user_id}`,
    expiresAt: new Date(Date.now() + lifetime * 60_000).toISOString(),
    user,
    doctor,
  };
}

function diagnosisCentreId(response: HospitalLoginResponse): string {
  const hospital = response.hospitals?.[0];
  return (
    textId(response.diag_centre_id) ||
    textId(response.diagnosis_centre_id) ||
    textId(hospital?.diag_centre_id) ||
    textId(hospital?.diagnosis_centre_id) ||
    textId(response.diag_centres?.[0]?.diag_centre_id)
  );
}

function textId(value: string | number | undefined): string {
  if (value === undefined || value === null) {
    return '';
  }
  return String(value).trim();
}

function usablePhoto(path: string | undefined): string | null {
  if (!path) {
    return null;
  }
  if (path.startsWith('http')) {
    return path;
  }
  if (!environment.loginUrl.startsWith('http')) {
    return null;
  }
  return `${new URL(environment.loginUrl).origin}${path}`;
}
