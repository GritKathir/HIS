export interface AppEnvironment {
  production: boolean;
  appName: string;
  appVersion: string;
  apiUrl: string;
  loginUrl: string;
  apiTimeoutMs: number;
  useMockApi: boolean;
}
