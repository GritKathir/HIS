import type { HttpInterceptorFn } from '@angular/common/http';
import { HttpErrorResponse } from '@angular/common/http';
import { retry, TimeoutError, timer } from 'rxjs';

import { isApiRequest } from '../constants/api.constants';

export const retryInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url) || request.method !== 'GET') {
    return next(request);
  }

  return next(request).pipe(
    retry({
      count: 2,
      delay: (error, attempt) => {
        if (!isRetryable(error)) {
          throw error;
        }
        return timer(200 * attempt);
      },
    }),
  );
};

export function isRetryable(error: unknown): boolean {
  if (error instanceof TimeoutError) {
    return true;
  }

  return (
    error instanceof HttpErrorResponse &&
    (error.status === 0 || error.status === 502 || error.status === 503 || error.status === 504)
  );
}
