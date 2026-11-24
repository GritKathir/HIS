import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';

import { RegistrationApi } from './registration-api.service';

describe('RegistrationApi', () => {
  let api: RegistrationApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(RegistrationApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('loads salutations from the hospital list', () => {
    let label = '';
    api.salutations().subscribe((rows) => {
      label = rows[0]?.label ?? '';
    });

    const request = http.expectOne(`${environment.hospitalApiUrl}/gen/sal`);
    expect(request.request.method).toBe('GET');
    expect(request.request.responseType).toBe('text');
    request.flush(JSON.stringify({ salutations: [{ salutation_id: '1', salutation_desc: 'Mr' }] }));

    expect(label).toBe('Mr');
  });

  it('posts the location name as JSON', () => {
    api.locations('madurai').subscribe();

    const request = http.expectOne(`${environment.hospitalApiUrl}/usercontroller/locbyname`);
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.get('Content-Type')).toContain('application/json');
    expect(request.request.body).toEqual({ name: 'madurai' });
    request.flush(JSON.stringify({ locations: [] }));
  });

  it('posts the inpatient list request', () => {
    api
      .inpatients({
        doc_reg_id: '718',
        hptl_clinic_id: '222',
        country: 'IN',
        imei: '192.168.10.30',
        type: 'doctor',
        inpat_type: 'self',
        floor: 'All',
      })
      .subscribe();

    const request = http.expectOne(`${environment.hospitalApiUrl}/inpat/gpat`);
    expect(request.request.body).toEqual({
      doc_reg_id: '718',
      hptl_clinic_id: '222',
      country: 'IN',
      imei: '192.168.10.30',
      type: 'doctor',
      inpat_type: 'self',
      floor: 'All',
    });
    request.flush(JSON.stringify({ inpat_list: [] }));
  });
});
