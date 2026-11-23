import { environment } from '../../../environments/environment';

export function apiBaseUrl(): string {
  return environment.apiUrl.replace(/\/$/, '');
}

export function isApiRequest(url: string): boolean {
  const base = apiBaseUrl();
  return url === base || url.startsWith(`${base}/`);
}

export function apiUrl(path: string): string {
  return `${apiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}
