import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

import { ApiException, toApiException } from './api-error.model';

describe('toApiException', () => {
  it('keeps an existing API exception', () => {
    const error = new ApiException('camera', 'Camera permission was denied.');
    expect(toApiException(error)).toBe(error);
  });

  it('describes timeouts and server messages', () => {
    expect(toApiException(new TimeoutError()).code).toBe('timeout');
    const httpError = new HttpErrorResponse({
      status: 401,
      error: { message: 'The email or password is not recognized.' },
    });
    expect(toApiException(httpError).message).toBe('The email or password is not recognized.');
  });
});
