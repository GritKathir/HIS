import { HttpRequest, HttpResponse } from '@angular/common/http';
import { firstValueFrom, of } from 'rxjs';

import { mockApiInterceptor } from './mock-api.interceptor';

describe('mockApiInterceptor', () => {
  it('sends the hospital login to the live service', async () => {
    const request = new HttpRequest(
      'POST',
      'http://192.168.10.7:8080/GritRestfulStaging/usercontroller/provlogn',
      'cipher-text',
    );
    let forwarded = false;

    await firstValueFrom(
      mockApiInterceptor(request, (outgoing) => {
        forwarded = outgoing === request;
        return of(new HttpResponse({ status: 200, body: 'live' }));
      }),
    );

    expect(forwarded).toBe(true);
  });
});
