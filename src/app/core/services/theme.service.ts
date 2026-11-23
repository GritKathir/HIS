import { Injectable, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';

import { STORAGE_KEYS } from '../constants/storage-keys';

export type ThemeMode = 'system' | 'light' | 'dark';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly mode = signal<ThemeMode>('light');
  private media: MediaQueryList | null = null;

  async hydrate(): Promise<void> {
    try {
      const stored = await Preferences.get({ key: STORAGE_KEYS.theme });
      if (stored.value === 'light' || stored.value === 'dark') {
        this.mode.set(stored.value);
      } else {
        this.mode.set('light');
      }
    } catch {
      this.mode.set('light');
    }

    this.apply();
    this.watchSystem();
  }

  async setMode(mode: ThemeMode): Promise<void> {
    this.mode.set(mode);
    this.apply();
    try {
      await Preferences.set({ key: STORAGE_KEYS.theme, value: mode });
    } catch {
      // The in-memory choice still applies for this visit.
    }
  }

  private apply(): void {
    const dark = this.mode() === 'dark' || (this.mode() === 'system' && this.prefersDark());
    document.documentElement.classList.toggle('ion-palette-dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  }

  private prefersDark(): boolean {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  private watchSystem(): void {
    if (this.media) {
      return;
    }
    this.media = window.matchMedia('(prefers-color-scheme: dark)');
    this.media.addEventListener('change', () => {
      if (this.mode() === 'system') {
        this.apply();
      }
    });
  }
}
