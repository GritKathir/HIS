import { APP_ROUTES } from '../constants/routes';

export function safeReturnUrl(value: string | null | undefined, fallback: string = APP_ROUTES.dashboard): string {
  if (!value) {
    return fallback;
  }

  const path = value.trim();
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.startsWith('/\\') ||
    path.startsWith('/login') ||
    path.includes('://') ||
    path.includes('\\')
  ) {
    return fallback;
  }

  return path;
}
