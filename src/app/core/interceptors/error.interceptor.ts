import type { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { isApiRequest } from '../constants/api.constants';
import { APP_ROUTES } from '../constants/routes';
import { SKIP_AUTH } from '../http/http-context';
import { toApiException } from '../models/api-error.model';
import { AuthService } from '../services/auth.service';

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url)) {
    return next(request);
  }

  const auth = inject(AuthService);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: unknown) => {
      const apiError = toApiException(error);
      if (apiError.status === 401 && !request.context.get(SKIP_AUTH)) {
        auth.clearLocal();
        void router.navigateByUrl(APP_ROUTES.login);
      }
      return throwError(() => apiError);
    }),
  );
};
