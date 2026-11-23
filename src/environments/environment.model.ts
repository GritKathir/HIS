export interface AppEnvironment {
  production: boolean;
  appName: string;
  appVersion: string;
  apiUrl: string;
  hospitalApiUrl: string;
  loginUrl: string;
  apiTimeoutMs: number;
  useMockApi: boolean;
}
