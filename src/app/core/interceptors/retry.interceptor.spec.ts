import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimeoutError } from 'rxjs';

import { apiUrl } from '../constants/api.constants';
import { ApiClient } from '../services/api-client.service';

import { isRetryable, retryInterceptor } from './retry.interceptor';

describe('retryInterceptor', () => {
  it('retries network and gateway failures only', () => {
    expect(isRetryable(new TimeoutError())).toBe(true);
    expect(isRetryable(new HttpErrorResponse({ status: 503 }))).toBe(true);
    expect(isRetryable(new HttpErrorResponse({ status: 404 }))).toBe(false);
    expect(isRetryable(new HttpErrorResponse({ status: 401 }))).toBe(false);
  });

  it('retries a failed GET and then returns the ward payload', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([retryInterceptor])), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const api = TestBed.inject(ApiClient);
    const pending = new Promise<string>((resolve, reject) => {
      api.get<string>('/dashboard').subscribe({
        next: (value) => resolve(value),
        error: (error: unknown) => reject(error instanceof Error ? error : new Error('retry failed')),
      });
    });

    http.expectOne(apiUrl('/dashboard')).flush(null, { status: 503, statusText: 'Unavailable' });
    await new Promise((resolve) => setTimeout(resolve, 220));
    http.expectOne(apiUrl('/dashboard')).flush({ data: 'ready' });

    await expect(pending).resolves.toBe('ready');
    http.verify();
  });
});
