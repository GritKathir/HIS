import { Injectable, signal } from '@angular/core';

import type { HospitalInpatient } from './inpatient-list';

@Injectable({ providedIn: 'root' })
export class InpatientDirectory {
  private readonly rows = signal<HospitalInpatient[]>([]);

  remember(patients: readonly HospitalInpatient[]): void {
    const next = new Map(this.rows().map((row) => [row.mrNo, row]));
    for (const patient of patients) {
      if (patient.mrNo) next.set(patient.mrNo, patient);
    }
    this.rows.set([...next.values()]);
  }

  find(mrNo: string): HospitalInpatient | null {
    return this.rows().find((row) => row.mrNo === mrNo) ?? null;
  }
}
