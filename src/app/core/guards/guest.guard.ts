import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';

import { APP_ROUTES } from '../constants/routes';
import { AuthService } from '../services/auth.service';
import { safeReturnUrl } from '../utils/return-url';

export const guestGuard: CanActivateFn = async (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  await auth.whenReady();

  if (!auth.isAuthenticated()) {
    return true;
  }

  const returnUrl = safeReturnUrl(route.queryParamMap.get('returnUrl'), APP_ROUTES.dashboard);
  return router.parseUrl(returnUrl);
};
