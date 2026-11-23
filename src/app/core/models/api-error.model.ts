import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

export class ApiException extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 0,
  ) {
    super(message);
    this.name = 'ApiException';
  }
}

export function messageOf(error: unknown): string {
  return error instanceof ApiException ? error.message : 'Something went wrong. Try again.';
}

export function toApiException(error: unknown): ApiException {
  if (error instanceof ApiException) {
    return error;
  }

  if (error instanceof TimeoutError) {
    return new ApiException('timeout', 'The request timed out. Check the connection and try again.');
  }

  if (error instanceof HttpErrorResponse) {
    return new ApiException(codeFor(error.status), readMessage(error), error.status);
  }

  return new ApiException('unknown', 'Something went wrong. Try again.');
}

function codeFor(status: number): string {
  if (status === 0) {
    return 'offline';
  }
  if (status === 401) {
    return 'unauthorized';
  }
  if (status === 403) {
    return 'forbidden';
  }
  if (status === 404) {
    return 'not-found';
  }
  if (status >= 500) {
    return 'server';
  }
  return 'request';
}

function readMessage(error: HttpErrorResponse): string {
  const body = error.error as { message?: unknown } | null;
  if (body && typeof body.message === 'string' && body.message.length > 0 && body.message.length < 180) {
    return body.message;
  }
  if (error.status === 0) {
    return 'The network is unavailable. Ward data cannot refresh right now.';
  }
  if (error.status === 401) {
    return 'Sign in again to continue.';
  }
  if (error.status === 404) {
    return 'That record is not available.';
  }
  if (error.status >= 500) {
    return 'The hospital service did not respond. Try again shortly.';
  }
  return 'The request could not be completed.';
}
