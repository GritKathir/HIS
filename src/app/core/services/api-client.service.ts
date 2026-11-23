import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs';

import { apiUrl } from '../constants/api.constants';
import { requestContext, type RequestFlags } from '../http/http-context';
import type { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);

  get<T>(path: string, options?: RequestFlags): Observable<T> {
    return this.http
      .get<ApiResponse<T>>(apiUrl(path), { context: requestContext(options) })
      .pipe(map((response) => response.data));
  }

  post<T>(path: string, body: unknown, options?: RequestFlags): Observable<T> {
    return this.http
      .post<ApiResponse<T>>(apiUrl(path), body, { context: requestContext(options) })
      .pipe(map((response) => response.data));
  }

  put<T>(path: string, body: unknown, options?: RequestFlags): Observable<T> {
    return this.http
      .put<ApiResponse<T>>(apiUrl(path), body, { context: requestContext(options) })
      .pipe(map((response) => response.data));
  }
}
