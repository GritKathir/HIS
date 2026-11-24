import { Injectable } from '@angular/core';

import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class NetworkLog {
  request(url: string, payload: unknown): void {
    console.info('API', url);
    console.info('base url', apiBase(url));
    console.info('endpoint', apiEndpoint(url));
    console.info('payload', payload ?? null);
  }

  response(url: string, body: unknown): void {
    console.info('response', apiEndpoint(url), body);
  }
}

export function apiBase(url: string): string {
  const hospital = environment.hospitalApiUrl.replace(/\/$/, '');
  const app = environment.apiUrl.replace(/\/$/, '');
  if (url.startsWith(hospital)) return hospital;
  if (url.startsWith(app)) return app;
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

export function apiEndpoint(url: string): string {
  const base = apiBase(url);
  if (url.startsWith(base)) {
    return url.slice(base.length).replace(/^\//, '');
  }
  return url;
}
