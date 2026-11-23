import type { AppEnvironment } from './environment.model';

export const environment = {
  production: false,
  appName: 'Harvis HIS',
  appVersion: '0.1.0',
  apiUrl: 'http://localhost:8088/api',
  loginUrl: '/GritRestfulStaging/usercontroller/usrlogn',
  apiTimeoutMs: 15000,
  useMockApi: true,
} satisfies AppEnvironment;
