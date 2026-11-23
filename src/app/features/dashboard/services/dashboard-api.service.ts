import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import type { PatientSummary, WardBoard } from '../../../core/models/patient.model';
import { ApiClient } from '../../../core/services/api-client.service';

@Injectable({ providedIn: 'root' })
export class DashboardApiService {
  private readonly api = inject(ApiClient);

  board(): Observable<WardBoard> {
    return this.api.get<WardBoard>('/dashboard');
  }

  patient(patientId: string): Observable<PatientSummary> {
    return this.api.get<PatientSummary>(`/patients/${encodeURIComponent(patientId)}`);
  }
}
