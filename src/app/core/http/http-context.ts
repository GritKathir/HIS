import { HttpContext, HttpContextToken } from '@angular/common/http';

export const SKIP_AUTH = new HttpContextToken<boolean>(() => false);
export const SKIP_LOADING = new HttpContextToken<boolean>(() => false);

export interface RequestFlags {
  skipAuth?: boolean;
  skipLoading?: boolean;
}

export function requestContext(options?: RequestFlags): HttpContext {
  return new HttpContext().set(SKIP_AUTH, options?.skipAuth ?? false).set(SKIP_LOADING, options?.skipLoading ?? false);
}
