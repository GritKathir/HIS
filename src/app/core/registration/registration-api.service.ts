import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { catchError, map, throwError, timeout } from 'rxjs';

import { environment } from '../../../environments/environment';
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
import { registrationOutcome, type RegistrationOutcome } from './registration-payload';

@Injectable({ providedIn: 'root' })
export class RegistrationApi {
  private readonly http = inject(HttpClient);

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
    return this.http
      .request(method, hospitalUrl(path), {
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
            return parseHospitalBody(raw);
          } catch {
            throw new ApiException('unknown', 'The hospital service response could not be read.');
          }
        }),
        catchError((error: unknown) => throwError(() => toApiException(error))),
      );
  }
}
