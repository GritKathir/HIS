import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { DeepLinkService } from './deep-link.service';

describe('DeepLinkService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([])],
    });
  });

  it('accepts Harvis ward links and rejects unrelated urls', () => {
    const service = TestBed.inject(DeepLinkService);

    expect(service.toAppPath({ url: 'harvis://tabs/dashboard/patients/p-1001' })).toBe(
      '/tabs/dashboard/patients/p-1001',
    );
    expect(service.toAppPath({ url: 'https://harvis.health/tabs/dashboard' })).toBe('/tabs/dashboard');
    expect(service.toAppPath({ url: 'https://example.com/phish' })).toBeNull();
  });
});
