export interface AppEnvironment {
  production: boolean;
  appName: string;
  appVersion: string;
  apiUrl: string;
  hospitalApiUrl: string;
  loginUrl: string;
  voiceRxUrl: string;
  voiceClinicalUrl: string;
  apiTimeoutMs: number;
  useMockApi: boolean;
}
