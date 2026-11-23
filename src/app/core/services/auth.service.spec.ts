import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { apiUrl } from '../constants/api.constants';
import type { AuthSession } from '../models/session.model';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const session: AuthSession = {
    accessToken: 'token-1',
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    user: {
      id: 'staff-1',
      fullName: 'Ananya Rao',
      email: 'ananya.rao@harvis.health',
      role: 'Consultant physician',
      department: 'General medicine',
      employeeId: 'H-10482',
      phone: '+91 98450 22110',
      avatarUrl: null,
    },
  };

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('keeps the session after a successful sign-in', () => {
    let signedIn = false;
    service.login({ email: session.user.email, password: 'WardRound1842' }).subscribe(() => {
      signedIn = true;
    });

    const request = http.expectOne(apiUrl('/auth/login'));
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ data: session });

    expect(signedIn).toBe(true);
    expect(service.accessToken()).toBe('token-1');
    expect(service.isAuthenticated()).toBe(true);
  });

  it('does not authenticate when the API rejects the password', () => {
    let failed = false;
    service.login({ email: session.user.email, password: 'wrong-password' }).subscribe({
      error: () => {
        failed = true;
      },
    });

    http
      .expectOne(apiUrl('/auth/login'))
      .flush({ message: 'The email or password is not recognized.' }, { status: 401, statusText: 'Unauthorized' });

    expect(failed).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
  });
});
