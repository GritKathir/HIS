import { inject, Injectable, signal } from '@angular/core';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs';

import type { LoginRequest, AuthSession } from '../models/session.model';
import type { StaffUser } from '../models/user.model';

import { ApiClient } from './api-client.service';
import { TokenStorageService } from './token-storage.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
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
    return this.api.post<AuthSession>('/auth/login', credentials, { skipAuth: true }).pipe(
      tap((session) => {
        this.session.set(session);
        void this.storage.saveSession(session);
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

function isExpired(session: AuthSession): boolean {
  return new Date(session.expiresAt).getTime() <= Date.now();
}
