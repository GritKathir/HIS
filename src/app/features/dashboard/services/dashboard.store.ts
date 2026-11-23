import { inject, Injectable, signal } from '@angular/core';

import { messageOf } from '../../../core/models/api-error.model';
import type { WardBoard } from '../../../core/models/patient.model';

import { DashboardApiService } from './dashboard-api.service';

@Injectable({ providedIn: 'root' })
export class DashboardStore {
  private readonly api = inject(DashboardApiService);

  readonly board = signal<WardBoard | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  load(force = false, done?: () => void): void {
    if (this.loading()) {
      done?.();
      return;
    }
    if (this.board() && !force) {
      done?.();
      return;
    }

    this.loading.set(true);
    if (force) {
      this.error.set(null);
    }

    this.api.board().subscribe({
      next: (board) => {
        this.board.set(board);
        this.error.set(null);
        this.loading.set(false);
        done?.();
      },
      error: (error: unknown) => {
        this.error.set(messageOf(error));
        this.loading.set(false);
        done?.();
      },
    });
  }
}
