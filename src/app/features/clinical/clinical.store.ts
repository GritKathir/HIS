import { computed, Injectable, signal } from '@angular/core';

import type {
  AdmissionRecord,
  AssessmentRecord,
  ClinicalDocument,
  ClinicAppointment,
  ClinicalPatient,
  PrescriptionRecord,
} from './clinical.model';
import { ClinicalRegistry } from './clinical.registry';

@Injectable({ providedIn: 'root' })
export class ClinicalStore {
  private readonly registry = new ClinicalRegistry(typeof localStorage === 'undefined' ? null : localStorage);
  private readonly revision = signal(0);

  readonly patients = computed(() => {
    this.revision();
    return [...this.registry.patients];
  });
  readonly inpatients = computed(() => {
    this.revision();
    return this.registry.inpatients();
  });

  patient(mrNo: string): ClinicalPatient | null {
    this.revision();
    return this.registry.patient(mrNo);
  }

  assessment(mrNo: string): AssessmentRecord | null {
    this.revision();
    return this.registry.assessment(mrNo);
  }

  admission(mrNo: string): AdmissionRecord | null {
    this.revision();
    return this.registry.admission(mrNo);
  }

  prescriptions(mrNo: string): PrescriptionRecord[] {
    this.revision();
    return this.registry.prescriptionsFor(mrNo);
  }

  prescription(id: string): PrescriptionRecord | null {
    this.revision();
    return this.registry.prescriptions.find((item) => item.id === id) ?? null;
  }

  freeBeds(ward: string, exceptMr = ''): string[] {
    this.revision();
    return this.registry.freeBeds(ward, exceptMr);
  }

  register(
    patient: ClinicalPatient,
    prefix = 'SSH',
    today = new Date(),
    assignedMr = '',
  ): { mrNo: string } | { errors: string[] } {
    const result = this.registry.register(patient, prefix, today, assignedMr);
    this.touch();
    return result;
  }

  saveAssessment(record: AssessmentRecord): { errors: string[] } | { ok: true } {
    const result = this.registry.saveAssessment(record);
    this.touch();
    return result;
  }

  savePrescription(record: PrescriptionRecord): { errors: string[] } | { id: string } {
    const result = this.registry.savePrescription(record);
    this.touch();
    return result;
  }

  updateAdmission(record: AdmissionRecord): { errors: string[] } | { ok: true } {
    const result = this.registry.updateAdmission(record);
    this.touch();
    return result;
  }

  discharge(
    mrNo: string,
    date: string,
    time: AdmissionRecord['dischargeTime'],
    reason: string,
  ): { errors: string[] } | { ok: true } {
    const result = this.registry.discharge(mrNo, date, time, reason);
    this.touch();
    return result;
  }

  addDocument(mrNo: string, document: ClinicalDocument): { errors: string[] } | { ok: true } {
    const result = this.registry.addDocument(mrNo, document);
    this.touch();
    return result;
  }

  appointments(): ClinicAppointment[] {
    this.revision();
    return [...this.registry.appointments];
  }

  saveAppointment(item: ClinicAppointment): void {
    this.registry.saveAppointment(item);
    this.touch();
  }

  recordConsent(mrNo: string): void {
    this.registry.markConsent(mrNo);
    this.touch();
  }

  private touch(): void {
    this.revision.update((value) => value + 1);
  }
}
