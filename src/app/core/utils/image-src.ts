import { environment } from '../../../environments/environment';

export const PROFILE_PLACEHOLDER = 'assets/profile-placeholder.svg';

export function safeImageSrc(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }

  if (
    value.startsWith('data:image/') ||
    value.startsWith('blob:') ||
    value.startsWith('https://') ||
    value.startsWith('capacitor://') ||
    value.startsWith('ionic://') ||
    value.startsWith('http://localhost') ||
    value.startsWith('assets/')
  ) {
    return value;
  }

  if (value.startsWith('http://') && isHospitalImage(value)) {
    return value;
  }

  return null;
}

export function profileImage(value: string | null | undefined): string {
  return safeImageSrc(value) ?? PROFILE_PLACEHOLDER;
}

function isHospitalImage(value: string): boolean {
  try {
    return new URL(value).origin === new URL(environment.hospitalApiUrl).origin;
  } catch {
    return false;
  }
}
