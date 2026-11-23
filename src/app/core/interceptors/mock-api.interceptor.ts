import type { HttpInterceptorFn } from '@angular/common/http';
import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { delay, of, throwError } from 'rxjs';

import { apiBaseUrl, apiUrl, isApiRequest } from '../constants/api.constants';
import { DEMO_ACCOUNT } from '../constants/demo-account';
import type { ApiResponse } from '../models/api-response.model';
import type { WardBoard } from '../models/patient.model';
import type { LoginRequest } from '../models/session.model';
import type { StaffUser } from '../models/user.model';

const staff: StaffUser = {
  id: 'staff-10482',
  fullName: 'Ananya Rao',
  email: DEMO_ACCOUNT.email,
  role: 'Consultant physician',
  department: 'General medicine',
  employeeId: 'H-10482',
  phone: '+91 98450 22110',
  avatarUrl: null,
};

const board: WardBoard = {
  generatedAt: '2026-11-23T06:30:00.000Z',
  census: { inpatients: 4, dischargesDue: 1, critical: 1 },
  patients: [
    {
      id: 'p-1001',
      name: 'Meera Iyer',
      mrn: 'MRN-44120',
      ward: 'Ward B',
      bed: 'B-12',
      status: 'critical',
      note: 'Potassium 6.1. Repeat lab is due this hour.',
    },
    {
      id: 'p-1002',
      name: 'Joseph Mathew',
      mrn: 'MRN-44188',
      ward: 'Ward B',
      bed: 'B-04',
      status: 'watch',
      note: 'Post-op day 1. Pain score trending down.',
    },
    {
      id: 'p-1003',
      name: 'Fatima Khan',
      mrn: 'MRN-43902',
      ward: 'Ward A',
      bed: 'A-07',
      status: 'stable',
      note: 'Discharge summary is ready for review.',
    },
    {
      id: 'p-1004',
      name: 'Ravi Menon',
      mrn: 'MRN-44215',
      ward: 'Ward A',
      bed: 'A-02',
      status: 'stable',
      note: 'Awaiting physiotherapy clearance.',
    },
  ],
};

export const mockApiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isApiRequest(request.url)) {
    return next(request);
  }

  const path = request.url.slice(apiBaseUrl().length);
  const response = mockResponse(request.method, path, request.body);

  if (response instanceof HttpErrorResponse) {
    return throwError(() => response);
  }

  return of(response).pipe(delay(160));
};

function mockResponse(
  method: string,
  path: string,
  body: unknown,
): HttpResponse<ApiResponse<unknown>> | HttpErrorResponse {
  if (method === 'POST' && path === '/auth/login') {
    const login = body as LoginRequest;
    const user = login.user?.trim().toLowerCase();
    if (user !== DEMO_ACCOUNT.email || login.password !== DEMO_ACCOUNT.password) {
      return new HttpErrorResponse({
        status: 401,
        statusText: 'Unauthorized',
        url: apiUrl(path),
        error: { message: 'The email or password is not recognized.' },
      });
    }

    return ok({
      accessToken: 'demo-access-token',
      expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
      user: { ...staff },
    });
  }

  if (method === 'POST' && path === '/auth/logout') {
    return ok(null);
  }

  if (method === 'GET' && path === '/dashboard') {
    return ok({
      ...board,
      generatedAt: new Date().toISOString(),
      patients: board.patients.map((patient) => ({ ...patient })),
    });
  }

  if (method === 'GET' && path.startsWith('/patients/')) {
    const patient = board.patients.find((item) => item.id === decodeURIComponent(path.slice('/patients/'.length)));
    if (!patient) {
      return new HttpErrorResponse({
        status: 404,
        statusText: 'Not Found',
        url: apiUrl(path),
        error: { message: 'That patient is not on the current ward board.' },
      });
    }
    return ok({ ...patient });
  }

  if (method === 'GET' && path === '/profile') {
    return ok({ ...staff });
  }

  if (method === 'PUT' && path === '/profile/avatar') {
    const avatar = body as { avatarUrl?: string };
    staff.avatarUrl = avatar.avatarUrl ?? null;
    return ok({ ...staff });
  }

  return new HttpErrorResponse({
    status: 404,
    statusText: 'Not Found',
    url: apiUrl(path),
    error: { message: 'That hospital service is not available in the mock API.' },
  });
}

function ok<T>(data: T): HttpResponse<ApiResponse<T>> {
  return new HttpResponse({ status: 200, body: { data } });
}
