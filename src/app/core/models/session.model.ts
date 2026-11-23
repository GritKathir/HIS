import type { StaffUser } from './user.model';

export interface AuthSession {
  accessToken: string;
  expiresAt: string;
  user: StaffUser;
}

export interface LoginRequest {
  email: string;
  password: string;
}
