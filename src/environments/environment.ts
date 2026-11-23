import type { AppEnvironment } from './environment.model';

export const environment = {
  production: false,
  appName: 'Harvis HIS',
  appVersion: '0.1.0',
  apiUrl: 'http://localhost:8088/api',
  hospitalApiUrl: 'http://192.168.10.7:8080/GritRestfulStaging',
  loginUrl: 'http://192.168.10.7:8080/GritRestfulStaging/usercontroller/provlogn',
  apiTimeoutMs: 15000,
  useMockApi: true,
} satisfies AppEnvironment;
