export interface StaffUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  department: string;
  employeeId: string;
  phone: string;
  avatarUrl: string | null;
  hospitalName?: string;
  qualifications?: string[];
}
