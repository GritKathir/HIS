import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonSkeletonText,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { APP_ROUTES } from '../../../../core/constants/routes';
import { messageOf } from '../../../../core/models/api-error.model';
import type { PatientSummary } from '../../../../core/models/patient.model';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { DashboardApiService } from '../../services/dashboard-api.service';

interface PatientView {
  patient: PatientSummary | null;
  error: string | null;
}

@Component({
  selector: 'app-patient-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonTitle,
    IonContent,
    IonSkeletonText,
    ErrorStateComponent,
  ],
  templateUrl: './patient-detail.page.html',
})
export class PatientDetailPage {
  private readonly api = inject(DashboardApiService);
  private readonly attempt = signal(0);

  readonly patientId = input.required<string>();
  readonly boardHref = APP_ROUTES.dashboard;
  readonly view = signal<PatientView>({ patient: null, error: null });

  constructor() {
    effect((onCleanup) => {
      const patientId = this.patientId();
      this.attempt();
      this.view.set({ patient: null, error: null });
      const subscription = this.api.patient(patientId).subscribe({
        next: (patient) => this.view.set({ patient, error: null }),
        error: (error: unknown) => this.view.set({ patient: null, error: messageOf(error) }),
      });
      onCleanup(() => subscription.unsubscribe());
    });
  }

  retry(): void {
    this.attempt.update((value) => value + 1);
  }
}
