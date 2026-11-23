import { Injectable } from '@angular/core';
import { KeychainAccess, SecureStorage } from '@aparajita/capacitor-secure-storage';
import { Capacitor } from '@capacitor/core';

import { STORAGE_KEYS } from '../constants/storage-keys';
import type { AuthSession } from '../models/session.model';

/**
 * Native builds keep the session in the iOS Keychain or Android Keystore.
 * The web build uses sessionStorage so the token leaves with the tab.
 * Production web sign-in should move to an httpOnly cookie set by the API.
 * The secure-storage plugin's own web fallback is localStorage, so it is not used here.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorageService {
  private nativeReady: Promise<void> | null = null;

  async readSession(): Promise<AuthSession | null> {
    try {
      const raw = Capacitor.isNativePlatform() ? await this.nativeGet() : sessionStorage.getItem(STORAGE_KEYS.session);
      return parseSession(raw);
    } catch {
      return null;
    }
  }

  async saveSession(session: AuthSession): Promise<void> {
    const raw = JSON.stringify(session);
    if (!Capacitor.isNativePlatform()) {
      sessionStorage.setItem(STORAGE_KEYS.session, raw);
      return;
    }

    await this.ensureNative();
    await SecureStorage.set(STORAGE_KEYS.session, raw);
  }

  async clearSession(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      sessionStorage.removeItem(STORAGE_KEYS.session);
      return;
    }

    await this.ensureNative();
    await SecureStorage.remove(STORAGE_KEYS.session);
  }

  private async nativeGet(): Promise<unknown> {
    await this.ensureNative();
    return SecureStorage.get(STORAGE_KEYS.session);
  }

  private ensureNative(): Promise<void> {
    this.nativeReady ??= (async () => {
      await SecureStorage.setSynchronize(false);
      await SecureStorage.setDefaultKeychainAccess(KeychainAccess.whenUnlockedThisDeviceOnly);
      await SecureStorage.setKeyPrefix('harvis.his.');
    })();
    return this.nativeReady;
  }
}

function parseSession(raw: unknown): AuthSession | null {
  const value = typeof raw === 'string' ? parseJson(raw) : raw;
  if (!value || typeof value !== 'object') {
    return null;
  }

  const session = value as Partial<AuthSession>;
  if (!session.accessToken || !session.expiresAt || !session.user?.id) {
    return null;
  }

  return session as AuthSession;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}
