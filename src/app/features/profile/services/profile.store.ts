import { inject, Injectable, signal } from '@angular/core';

import { messageOf } from '../../../core/models/api-error.model';
import type { StaffUser } from '../../../core/models/user.model';
import { AuthService } from '../../../core/services/auth.service';

import { ProfileApiService } from './profile-api.service';

@Injectable({ providedIn: 'root' })
export class ProfileStore {
  private readonly api = inject(ProfileApiService);
  private readonly auth = inject(AuthService);

  readonly profile = signal<StaffUser | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  load(force = false): void {
    if (this.loading() || (this.profile() && !force)) {
      return;
    }

    this.loading.set(true);
    this.error.set(null);
    this.api.profile().subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.auth.patchUser(profile);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error));
        this.loading.set(false);
      },
    });
  }

  updateAvatar(avatarUrl: string): void {
    this.saving.set(true);
    this.error.set(null);
    this.api.updateAvatar(avatarUrl).subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.auth.patchUser(profile);
        this.saving.set(false);
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error));
        this.saving.set(false);
      },
    });
  }
}
