export type PatientStatus = 'stable' | 'watch' | 'critical';

export interface PatientSummary {
  id: string;
  name: string;
  mrn: string;
  ward: string;
  bed: string;
  status: PatientStatus;
  note: string;
}

export interface WardCensus {
  inpatients: number;
  dischargesDue: number;
  critical: number;
}

export interface WardBoard {
  generatedAt: string;
  census: WardCensus;
  patients: PatientSummary[];
}
