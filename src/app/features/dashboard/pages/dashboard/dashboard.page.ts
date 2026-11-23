import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  IonBadge,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonRefresher,
  IonRefresherContent,
  IonSkeletonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { PatientStatus } from '../../../../core/models/patient.model';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { DashboardStore } from '../../services/dashboard.store';

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonSkeletonText,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  readonly store = inject(DashboardStore);

  constructor() {
    this.store.load();
  }

  refresh(event: CustomEvent): void {
    this.store.load(true, () => {
      void (event.target as HTMLIonRefresherElement).complete();
    });
  }

  statusColor(status: PatientStatus): string {
    if (status === 'critical') {
      return 'danger';
    }
    if (status === 'watch') {
      return 'warning';
    }
    return 'success';
  }

  statusLabel(status: PatientStatus): string {
    if (status === 'critical') {
      return 'Critical';
    }
    if (status === 'watch') {
      return 'Watch';
    }
    return 'Stable';
  }
}
