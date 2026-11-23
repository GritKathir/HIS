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
  pharmacies?: { pharmacy_name?: string }[];
  hospitals?: {
    hptl_clinic_id?: string;
    hptl_name?: string;
    pat_ident_prefix?: string;
    pharma_name?: string;
    diag_centre_name?: string;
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

const DEVICE_KEY = 'harvis.web-device';

export function hospitalLoginBody(user: string, password: string): HospitalLoginBody {
  return {
    email: false,
    user: user.trim(),
    password,
    imei: webDeviceId(),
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
    hospitalId: hospital?.hptl_clinic_id ?? '',
    hospitalName: hospital?.hptl_name ?? '',
    mrPrefix: hospital?.pat_ident_prefix || 'SSH',
    specialities,
    qualifications: response.qualifications ?? [],
    pharmacyName: response.pharmacies?.[0]?.pharmacy_name || hospital?.pharma_name || '',
    diagnosisCentre: response.diag_centre_name || hospital?.diag_centre_name || '',
    voiceEnabled: response.voice_enabled !== '0',
    canAssess: response.is_doc_assessment !== '0',
    canPrescribe: response.is_doc_rx_req !== '0',
    canAdmit: response.inpat_req !== '0',
    modules: (response.both_modules ?? []).filter((item) => item.view === '1').map((item) => ({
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

function usablePhoto(path: string | undefined): string | null {
  if (!path || path.endsWith('default.jpg')) {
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

function webDeviceId(): string {
  const existing = localStorage.getItem(DEVICE_KEY);
  if (existing) {
    return existing;
  }
  const created = `web-${crypto.randomUUID()}`;
  localStorage.setItem(DEVICE_KEY, created);
  return created;
}
