import type { StaffUser } from './user.model';

export interface DoctorModuleGrant {
  id: string;
  description: string;
  create: boolean;
  edit: boolean;
  view: boolean;
  delete: boolean;
  print: boolean;
}

export interface DoctorProfile {
  userId: string;
  hospitalId: string;
  hospitalName: string;
  mrPrefix: string;
  specialities: string[];
  qualifications: string[];
  pharmacyName: string;
  pharmacyId: string;
  diagnosisCentre: string;
  diagnosisCentreId: string;
  voiceEnabled: boolean;
  canAssess: boolean;
  canPrescribe: boolean;
  canAdmit: boolean;
  modules: DoctorModuleGrant[];
}

export interface AuthSession {
  accessToken: string;
  expiresAt: string;
  user: StaffUser;
  doctor?: DoctorProfile;
}

export interface LoginRequest {
  user: string;
  password: string;
}
