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
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import type { PatientStatus } from '../../../../core/models/patient.model';
import { CircularProgressComponent } from '../../../../motion/circular-progress.component';
import { CountUpComponent } from '../../../../motion/count-up.component';
import { ExpandableCardComponent } from '../../../../motion/expandable-card.component';
import { LineChartComponent } from '../../../../motion/line-chart.component';
import { RevealDirective } from '../../../../motion/reveal.directive';
import { SharedElementDirective } from '../../../../motion/shared-element.directive';
import { ShimmerComponent } from '../../../../motion/shimmer.component';
import { StaggerDirective } from '../../../../motion/stagger.directive';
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
    EmptyStateComponent,
    ErrorStateComponent,
    ShimmerComponent,
    CountUpComponent,
    CircularProgressComponent,
    LineChartComponent,
    ExpandableCardComponent,
    RevealDirective,
    StaggerDirective,
    SharedElementDirective,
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

  criticalShare(critical: number, inpatients: number): number {
    if (inpatients <= 0) {
      return 0;
    }
    return Math.round((critical / inpatients) * 100);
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
