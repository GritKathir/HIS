import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';
import { catchError, map, tap, throwError } from 'rxjs';

import { apiUrl } from '../constants/api.constants';
import { requestContext, type RequestFlags } from '../http/http-context';
import { NetworkLog } from '../http/network-log';
import type { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);
  private readonly network = inject(NetworkLog);

  get<T>(path: string, options?: RequestFlags): Observable<T> {
    return this.send(
      apiUrl(path),
      null,
      this.http.get<ApiResponse<T>>(apiUrl(path), { context: requestContext(options) }),
    );
  }

  post<T>(path: string, body: unknown, options?: RequestFlags): Observable<T> {
    const url = apiUrl(path);
    return this.send(url, body, this.http.post<ApiResponse<T>>(url, body, { context: requestContext(options) }));
  }

  put<T>(path: string, body: unknown, options?: RequestFlags): Observable<T> {
    const url = apiUrl(path);
    return this.send(url, body, this.http.put<ApiResponse<T>>(url, body, { context: requestContext(options) }));
  }

  private send<T>(url: string, payload: unknown, request: Observable<ApiResponse<T>>): Observable<T> {
    this.network.request(url, payload);
    return request.pipe(
      tap((response) => this.network.response(url, response)),
      map((response) => response.data),
      catchError((error: unknown) => {
        this.network.response(url, error);
        return throwError(() => error);
      }),
    );
  }
}
