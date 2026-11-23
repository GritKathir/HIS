import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, type RouterStateSnapshot, type UrlTree } from '@angular/router';

import { AuthService } from '../services/auth.service';

import { authGuard } from './auth.guard';
import { guestGuard } from './guest.guard';

describe('route guards', () => {
  function setup(authenticated: boolean): Router {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: {
            whenReady: () => Promise.resolve(),
            isAuthenticated: () => authenticated,
          },
        },
      ],
    });
    return TestBed.inject(Router);
  }

  it('sends anonymous staff to sign in and remembers the page', async () => {
    const router = setup(false);
    const result = await TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: '/tabs/profile' } as RouterStateSnapshot),
    );

    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Ftabs%2Fprofile');
  });

  it('allows a signed-in staff member onto the ward board', async () => {
    setup(true);
    const result = await TestBed.runInInjectionContext(() =>
      authGuard({} as never, { url: '/tabs/dashboard' } as RouterStateSnapshot),
    );

    expect(result).toBe(true);
  });

  it('sends a signed-in staff member away from the sign-in screen', async () => {
    const router = setup(true);
    const result = await TestBed.runInInjectionContext(() =>
      guestGuard({ queryParamMap: { get: () => '/tabs/settings' } } as never, {} as RouterStateSnapshot),
    );

    expect(router.serializeUrl(result as UrlTree)).toBe('/tabs/settings');
  });
});
