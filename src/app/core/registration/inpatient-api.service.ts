import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';

import {
  catalogOptions,
  doctorsFromPayload,
  inpatientDetail,
  medicinesFromPayload,
  saveMessage,
  specialitiesFromPayload,
  type CatalogOption,
  type InpatientDetail,
} from './inpatient-catalog';
import { RegistrationApi } from './registration-api.service';

@Injectable({ providedIn: 'root' })
export class InpatientApi {
  private readonly hospital = inject(RegistrationApi);

  surgeons(hospitalId: string): Observable<CatalogOption[]> {
    return this.hospital.hospital('POST', 'search/docbyhns', { hospital_id: hospitalId }).pipe(map(doctorsFromPayload));
  }

  specialities(hospitalId: string): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('POST', 'adm/gsplbyhptl', { hptl_clinic_id: hospitalId })
      .pipe(map(specialitiesFromPayload));
  }

  doctors(hospitalId: string, speciality: string): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('POST', 'search/docbyhs', { hptl_clinic_id: hospitalId, spl_name: speciality })
      .pipe(map(doctorsFromPayload));
  }

  anaesthetists(hospitalId: string): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('POST', 'inpat/gad', { hptl_clinic_id: hospitalId })
      .pipe(map((payload) => catalogOptions(payload, 'anaesthesia_doctors', 'doc_reg_id', 'name')));
  }

  anaesthesiaTypes(): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('GET', 'inpat/gat')
      .pipe(map((payload) => catalogOptions(payload, 'anaesthesia_types', 'type_id', 'description')));
  }

  sideEffects(): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('GET', 'inpat/gase')
      .pipe(map((payload) => catalogOptions(payload, 'anaes_effects', 'side_effect_id', 'description')));
  }

  wards(hospitalId: string): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('POST', 'inpat/gward', { hptl_clinic_id: hospitalId })
      .pipe(map((payload) => catalogOptions(payload, 'wards', 'ward_id', 'ward_name', 'floor')));
  }

  beds(hospitalId: string, wardId: string): Observable<CatalogOption[]> {
    return this.hospital.hospital('POST', 'inpat/gbw', { hptl_clinic_id: hospitalId, ward_id: wardId }).pipe(
      map((payload) =>
        catalogOptions(payload, 'bed_details', 'bed_no', 'name').map((bed, index) => ({
          id: `${bed.id}-${index}`,
          label: bed.label && bed.label !== 'Vacant' ? `${bed.id} · ${bed.label}` : bed.id,
          extra: bed.id,
        })),
      ),
    );
  }

  fluidTypes(): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('GET', 'inpat/giof')
      .pipe(map((payload) => catalogOptions(payload, 'fluid_types', 'fluid_type_id', 'description', 'input_output')));
  }

  searchDoctors(hospitalId: string, name: string): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('POST', 'search/docbyhns', { doc_name: name, hospital_id: hospitalId })
      .pipe(map(doctorsFromPayload));
  }

  searchMedicines(doctorId: string, name: string, pharmacyId: string): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('POST', 'pharmacontrol/nmeddetails', {
        drug_category: doctorId,
        drug_name: name,
        type: 'medicine',
        pharmacy_id: pharmacyId,
      })
      .pipe(map(medicinesFromPayload));
  }

  intakeSessions(): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('GET', 'prescription/dintypes')
      .pipe(map((payload) => catalogOptions(payload, 'drug_intake', 'drug_int_id', 'description')));
  }

  charges(hospitalId: string, wardId: string, name: string): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('POST', 'bill/gchgtypes', {
        hptl_clinic_id: hospitalId,
        provider: 'doctor',
        type: 'in-patient',
        charge_name: name,
        ward: wardId,
      })
      .pipe(map((payload) => catalogOptions(payload, 'charges', 'charge_id', 'charge_desc')));
  }

  reportTypes(): Observable<CatalogOption[]> {
    return this.hospital
      .hospital('GET', 'gen/dtypes')
      .pipe(map((payload) => catalogOptions(payload, 'doc_types', 'document_type_id', 'description')));
  }

  detail(body: Record<string, unknown>): Observable<InpatientDetail> {
    return this.hospital.hospital('POST', 'inpat/gpd', body).pipe(map(inpatientDetail));
  }

  save(path: string, body: Record<string, unknown>): Observable<string> {
    return this.hospital.hospital('POST', path, body).pipe(map(saveMessage));
  }
}
