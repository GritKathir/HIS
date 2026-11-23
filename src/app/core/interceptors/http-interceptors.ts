import type { HttpInterceptorFn } from '@angular/common/http';

import { environment } from '../../../environments/environment';

import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';
import { loadingInterceptor } from './loading.interceptor';
import { mockApiInterceptor } from './mock-api.interceptor';
import { retryInterceptor } from './retry.interceptor';
import { timeoutInterceptor } from './timeout.interceptor';

export function httpInterceptorFns(): HttpInterceptorFn[] {
  const interceptors = [loadingInterceptor, authInterceptor, errorInterceptor, retryInterceptor, timeoutInterceptor];

  if (environment.useMockApi) {
    interceptors.push(mockApiInterceptor);
  }

  return interceptors;
}
