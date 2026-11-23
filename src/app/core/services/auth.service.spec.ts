import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../../environments/environment';
import { decryptWire, encryptForWire, encryptText } from '../auth/hospital-cipher';

import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('keeps the doctor session from the hospital login', () => {
    let name = '';
    service.login({ user: 'ssh.omnath', password: 'secret' }).subscribe((session) => {
      name = session.user.fullName;
    });

    const request = http.expectOne(environment.loginUrl);
    expect(request.request.headers.get('Content-Type')).toBe('text/plain');
    expect(request.request.headers.get('Accept')).toBe('*/*');
    expect(String(request.request.body).startsWith('"')).toBe(false);
    expect(JSON.parse(decryptWire(String(request.request.body)))).toEqual(
      expect.objectContaining({
        email: false,
        user: 'ssh.omnath',
        password: 'secret',
        country: 'IN',
        type: 'doctor',
        flag: 'web',
        user_type: 'userid',
        imei: '192.168.10.30',
      }),
    );
    request.flush(
      encryptForWire(
        JSON.stringify({
          flag: 'true',
          user_id: '718',
          first_name: 'OMANN',
          last_name: 'QURESHI',
          role: 'Senior doctor',
          licence_code: 'SHC03',
          session_time_out: '30',
          profile_image: '/gritrest/images/doc/default.jpg',
          qualifications: ['MD., DM (Cardiology), FACC, FESC'],
          specializations: [{ spl_id: '3', spl_name: 'Cardiology' }],
          voice_enabled: '1',
          is_doc_assessment: '1',
          is_doc_rx_req: '1',
          inpat_req: '1',
          diag_centre_name: 'Unify diagnosis',
          diag_centre_id: '27',
          pharmacies: [{ pharmacy_name: 'Unify pharmacy' }],
          hospitals: [{ hptl_clinic_id: '222', hptl_name: 'Unify health hospital', pat_ident_prefix: 'SSH' }],
          both_modules: [
            {
              module_id: '6',
              description: 'Medical prescription',
              create: '1',
              edit: '1',
              view: '1',
              delete: '1',
              print: '1',
            },
          ],
        }),
      ),
    );

    expect(name).toBe('OMANN QURESHI');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.session()?.doctor?.hospitalId).toBe('222');
    expect(service.session()?.doctor?.diagnosisCentreId).toBe('27');
    expect(service.session()?.doctor?.hospitalName).toBe('Unify health hospital');
    expect(service.session()?.user.avatarUrl).toBe('http://192.168.10.7:8080/gritrest/images/doc/default.jpg');
    expect(service.session()?.doctor?.mrPrefix).toBe('SSH');
    expect(service.session()?.user.phone).toBe('');
  });

  it('does not authenticate when the hospital rejects the password', () => {
    let message = '';
    service.login({ user: 'ssh.omnath', password: 'wrong' }).subscribe({
      error: (error: Error) => {
        message = error.message;
      },
    });

    http
      .expectOne(environment.loginUrl)
      .flush(encryptText(JSON.stringify({ flag: 'false', message: 'Invalid user.' })));

    expect(message).toBe('Invalid user.');
    expect(service.isAuthenticated()).toBe(false);
  });
});
