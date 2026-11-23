export interface AppEnvironment {
  production: boolean;
  appName: string;
  appVersion: string;
  apiUrl: string;
  apiTimeoutMs: number;
  useMockApi: boolean;
}
