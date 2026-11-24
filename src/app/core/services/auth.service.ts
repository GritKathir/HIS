import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { catchError, map, tap, throwError, timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import { decryptWire, encryptForWire } from '../auth/hospital-cipher';
import { hospitalLoginBody, sessionFromHospitalLogin } from '../auth/hospital-login';
import { NetworkLog } from '../http/network-log';
import { ApiException, toApiException } from '../models/api-error.model';
import type { LoginRequest, AuthSession } from '../models/session.model';
import type { StaffUser } from '../models/user.model';

import { ApiClient } from './api-client.service';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly network = inject(NetworkLog);
  private readonly api = inject(ApiClient);
  private readonly storage = inject(TokenStorageService);
  private ready: Promise<void> | null = null;

  readonly session = signal<AuthSession | null>(null);

  hydrate(): Promise<void> {
    this.ready ??= this.storage
      .readSession()
      .then((session) => {
        if (session && !isExpired(session)) {
          this.session.set(session);
          return;
        }
        if (session) {
          void this.storage.clearSession();
        }
      })
      .catch(() => {
        this.session.set(null);
      });
    return this.ready;
  }

  whenReady(): Promise<void> {
    return this.ready ?? this.hydrate();
  }

  isAuthenticated(): boolean {
    const session = this.session();
    return !!session && !isExpired(session);
  }

  accessToken(): string | null {
    const session = this.session();
    if (!session || isExpired(session)) {
      return null;
    }
    return session.accessToken;
  }

  login(credentials: LoginRequest): Observable<AuthSession> {
    const plain = hospitalLoginBody(credentials.user, credentials.password);
    this.network.request(environment.loginUrl, plain);
    const payload = encryptForWire(JSON.stringify(plain));
    return this.http
      .post(environment.loginUrl, payload, {
        responseType: 'text',
        headers: { 'Content-Type': 'text/plain', Accept: '*/*' },
      })
      .pipe(
        timeout(environment.apiTimeoutMs),
        map((response) => {
          const plain = decryptWire(response);
          this.network.response(environment.loginUrl, plain || response);
          if (!plain) {
            throw new ApiException('unauthorized', 'The hospital sign-in response could not be read.', 401);
          }
          try {
            return sessionFromHospitalLogin(parseHospitalJson(plain), credentials.user);
          } catch (error) {
            throw new ApiException(
              'unauthorized',
              error instanceof Error ? error.message : 'Sign-in was not accepted.',
              401,
            );
          }
        }),
        tap((session) => {
          this.session.set(session);
          void this.storage.saveSession(session);
        }),
        catchError((error: unknown) => {
          if (!(error instanceof ApiException)) this.network.response(environment.loginUrl, error);
          if (error instanceof ApiException) {
            return throwError(() => error);
          }
          const apiError = toApiException(error);
          if (apiError.status === 0) {
            return throwError(() => new ApiException('offline', 'The hospital sign-in service could not be reached.'));
          }
          return throwError(() => apiError);
        }),
      );
  }

  logout(): Observable<unknown> {
    return this.api.post<unknown>('/auth/logout', {}, { skipAuth: true, skipLoading: true }).pipe(
      tap({
        next: () => this.clearLocal(),
        error: () => this.clearLocal(),
      }),
    );
  }

  patchUser(user: StaffUser): void {
    const session = this.session();
    if (!session) {
      return;
    }
    const next = { ...session, user };
    this.session.set(next);
    void this.storage.saveSession(next);
  }

  clearLocal(): void {
    this.session.set(null);
    void this.storage.clearSession();
  }
}

function parseHospitalJson(plain: string): Parameters<typeof sessionFromHospitalLogin>[0] {
  let value: unknown = JSON.parse(plain);
  if (typeof value === 'string') {
    value = JSON.parse(value);
  }
  return value as Parameters<typeof sessionFromHospitalLogin>[0];
}

function isExpired(session: AuthSession): boolean {
  return new Date(session.expiresAt).getTime() <= Date.now();
}
