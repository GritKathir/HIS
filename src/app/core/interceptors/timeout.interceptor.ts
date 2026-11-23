import type { HttpInterceptorFn } from '@angular/common/http';
import { timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import { isApiRequest } from '../constants/api.constants';

export const timeoutInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url)) {
    return next(request);
  }

  return next(request).pipe(timeout(environment.apiTimeoutMs));
};
