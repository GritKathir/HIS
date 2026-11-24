import type { AppEnvironment } from './environment.model';

export const environment = {
  production: true,
  appName: 'Harvis HIS',
  appVersion: '0.1.0',
  apiUrl: 'https://api.harvis.health/api',
  hospitalApiUrl: 'http://192.168.10.7:8080/GritRestfulStaging',
  loginUrl: 'http://192.168.10.7:8080/GritRestfulStaging/usercontroller/provlogn',
  voiceRxUrl: 'http://192.168.10.3:8449',
  voiceClinicalUrl: 'http://192.168.10.3:8999',
  apiTimeoutMs: 20000,
  useMockApi: false,
} satisfies AppEnvironment;
