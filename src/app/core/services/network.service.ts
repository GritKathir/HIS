import { Injectable, signal } from '@angular/core';
import { Network } from '@capacitor/network';

@Injectable({ providedIn: 'root' })
export class NetworkService {
  private readonly connected = signal(typeof navigator === 'undefined' ? true : navigator.onLine);
  private started = false;

  readonly online = this.connected.asReadonly();

  async start(): Promise<void> {
    if (this.started) {
      return;
    }
    this.started = true;

    try {
      const status = await Network.getStatus();
      this.connected.set(status.connected);
      await Network.addListener('networkStatusChange', (next) => this.connected.set(next.connected));
    } catch {
      window.addEventListener('online', () => this.connected.set(true));
      window.addEventListener('offline', () => this.connected.set(false));
    }
  }
}
