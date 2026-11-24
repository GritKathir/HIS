import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { catchError, map, throwError, timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
import { NetworkLog } from '../http/network-log';
import { ApiException, toApiException } from '../models/api-error.model';

import { appointmentCounts, type AppointmentDayCount } from './appointment-counts';
import {
  citiesFromPayload,
  hospitalToday,
  hospitalUrl,
  locationsFromPayload,
  optionsFromPayload,
  parseHospitalBody,
  type HospitalCity,
  type HospitalLocation,
  type HospitalOption,
} from './hospital-masters';
import { inpatientBoard, type InpatientBoard, type InpatientListRequest } from './inpatient-list';
import { registrationOutcome, type RegistrationOutcome } from './registration-payload';

@Injectable({ providedIn: 'root' })
export class RegistrationApi {
  private readonly http = inject(HttpClient);
  private readonly network = inject(NetworkLog);

  salutations(): Observable<HospitalOption[]> {
    return this.read('GET', 'gen/sal').pipe(map(optionsFromPayload));
  }

  relations(): Observable<HospitalOption[]> {
    return this.read('GET', 'usercontroller/getrelation').pipe(map(optionsFromPayload));
  }

  bloodGroups(): Observable<HospitalOption[]> {
    return this.read('GET', 'bd/bgroup').pipe(map(optionsFromPayload));
  }

  languages(): Observable<HospitalOption[]> {
    return this.read('GET', 'usercontroller/lng').pipe(map(optionsFromPayload));
  }

  referralChannels(): Observable<HospitalOption[]> {
    return this.read('GET', 'gen/glc').pipe(map(optionsFromPayload));
  }

  locations(name: string): Observable<HospitalLocation[]> {
    return this.read('POST', 'usercontroller/locbyname', { name }).pipe(map(locationsFromPayload));
  }

  cities(locationName: string, zipcode: string): Observable<HospitalCity[]> {
    return this.read('POST', 'gen/city', { loc_name: locationName, zipcode }).pipe(map(citiesFromPayload));
  }

  states(cityId: string): Observable<HospitalOption[]> {
    return this.read('POST', 'gen/state', { city_id: cityId }).pipe(map(optionsFromPayload));
  }

  countries(stateId: string): Observable<HospitalOption[]> {
    return this.read('POST', 'gen/count', { state_id: stateId }).pipe(map(optionsFromPayload));
  }

  currentDate(): Observable<Date | null> {
    return this.read('POST', 'adm/curdate?country=IN', { country: 'IN' }).pipe(map(hospitalToday));
  }

  inpatients(body: InpatientListRequest): Observable<InpatientBoard> {
    return this.read('POST', 'inpat/gpat', body).pipe(map(inpatientBoard));
  }

  hospital(method: 'GET' | 'POST', path: string, body?: unknown): Observable<unknown> {
    return this.read(method, path, body);
  }

  appointmentCounts(hospitalId: string, fromDate: string, toDate: string): Observable<AppointmentDayCount[]> {
    return this.read('POST', 'dash/gdocac', {
      hptl_clinic_id: hospitalId,
      from_date: fromDate,
      to_date: toDate,
    }).pipe(map(appointmentCounts));
  }

  register(body: Record<string, unknown>): Observable<RegistrationOutcome> {
    return this.read('POST', 'usercontroller/regclntn', body).pipe(map(registrationOutcome));
  }

  private read(method: 'GET' | 'POST', path: string, body?: unknown): Observable<unknown> {
    const url = hospitalUrl(path);
    this.network.request(url, body ?? null);
    return this.http
      .request(method, url, {
        body,
        responseType: 'text',
        headers: {
          Accept: 'application/json',
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
      })
      .pipe(
        timeout(environment.apiTimeoutMs),
        map((raw) => {
          try {
            const parsed = parseHospitalBody(raw);
            this.network.response(url, parsed);
            return parsed;
          } catch {
            this.network.response(url, raw);
            throw new ApiException('unknown', 'The hospital service response could not be read.');
          }
        }),
        catchError((error: unknown) => {
          if (!(error instanceof ApiException)) this.network.response(url, error);
          return throwError(() => (error instanceof ApiException ? error : toApiException(error)));
        }),
      );
  }
}
