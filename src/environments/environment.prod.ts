import type { AppEnvironment } from './environment.model';

export const environment = {
  production: true,
  appName: 'Harvis HIS',
  appVersion: '0.1.0',
  apiUrl: 'https://api.harvis.health/api',
  apiTimeoutMs: 20000,
  useMockApi: false,
} satisfies AppEnvironment;
