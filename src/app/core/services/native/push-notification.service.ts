import { Injectable, signal } from '@angular/core';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { PushNotifications } from '@capacitor/push-notifications';

import { STORAGE_KEYS } from '../../constants/storage-keys';

export type PushStatus = 'unsupported' | 'denied' | 'prompt' | 'granted' | 'registered';

@Injectable({ providedIn: 'root' })
export class PushNotificationService {
  readonly status = signal<PushStatus>('prompt');
  readonly enabled = signal(false);
  readonly busy = signal(false);
  readonly message = signal<string | null>(null);
  readonly token = signal<string | null>(null);

  private registrationHandle: PluginListenerHandle | null = null;
  private errorHandle: PluginListenerHandle | null = null;

  async refresh(): Promise<void> {
    const saved = await this.readSaved();
    this.enabled.set(saved);

    if (!Capacitor.isPluginAvailable('PushNotifications')) {
      this.markUnsupported();
      return;
    }

    try {
      const permission = await PushNotifications.checkPermissions();
      this.status.set(
        permission.receive === 'granted' ? 'granted' : permission.receive === 'denied' ? 'denied' : 'prompt',
      );
      if (saved && permission.receive === 'granted') {
        await this.listen();
        await PushNotifications.register();
      }
    } catch {
      this.markUnsupported();
    }
  }

  async setEnabled(next: boolean): Promise<void> {
    this.busy.set(true);
    this.message.set(null);
    try {
      if (!next) {
        this.enabled.set(false);
        await this.persist(false);
        if (Capacitor.isPluginAvailable('PushNotifications')) {
          await PushNotifications.unregister().catch(() => undefined);
        }
        if (this.status() !== 'unsupported') {
          this.status.set('prompt');
        }
        return;
      }

      if (!Capacitor.isPluginAvailable('PushNotifications')) {
        this.enabled.set(false);
        this.markUnsupported();
        return;
      }

      const permission = await PushNotifications.requestPermissions();
      if (permission.receive !== 'granted') {
        this.enabled.set(false);
        this.status.set('denied');
        await this.persist(false);
        this.message.set('Notification permission was denied.');
        return;
      }

      await this.listen();
      await PushNotifications.register();
      this.enabled.set(true);
      this.status.set('granted');
      await this.persist(true);
    } catch {
      this.enabled.set(false);
      this.markUnsupported();
    } finally {
      this.busy.set(false);
    }
  }

  private async listen(): Promise<void> {
    if (this.registrationHandle) {
      return;
    }

    this.registrationHandle = await PushNotifications.addListener('registration', (token) => {
      this.token.set(token.value);
      this.status.set('registered');
    });
    this.errorHandle = await PushNotifications.addListener('registrationError', () => {
      this.status.set('denied');
      this.enabled.set(false);
      this.message.set('This device did not register for notifications.');
    });
  }

  private markUnsupported(): void {
    this.status.set('unsupported');
    this.message.set('Push registration is available on the iOS and Android builds.');
  }

  private async readSaved(): Promise<boolean> {
    try {
      const stored = await Preferences.get({ key: STORAGE_KEYS.notifications });
      return stored.value === 'true';
    } catch {
      return false;
    }
  }

  private async persist(enabled: boolean): Promise<void> {
    try {
      await Preferences.set({ key: STORAGE_KEYS.notifications, value: enabled ? 'true' : 'false' });
    } catch {
      // The toggle still reflects the current visit.
    }
  }
}
