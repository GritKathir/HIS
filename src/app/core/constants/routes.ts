export const APP_ROUTES = {
  login: '/login',
  dashboard: '/tabs/dashboard',
  patients: '/tabs/appointments',
  profile: '/tabs/profile',
  settings: '/tabs/settings',
  patient: (patientId: string) => `/tabs/dashboard/patients/${encodeURIComponent(patientId)}`,
} as const;
