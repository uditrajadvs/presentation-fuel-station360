import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiClient {
  private readonly http = inject(HttpClient);

  get<T>(path: string): Promise<T> {
    return firstValueFrom(this.http.get<T>(`/api/v1/${path}`));
  }

  async write<T>(method: 'POST' | 'PUT' | 'PATCH', path: string, body: unknown): Promise<T> {
    const { headerName, token } = await this.get<{ headerName: string; token: string }>('auth/csrf');
    return firstValueFrom(this.http.request<T>(method, `/api/v1/${path}`, {
      body,
      headers: { [headerName]: token },
    }));
  }
}

export function apiError(error: unknown, fallback: string): string {
  const detail = error instanceof HttpErrorResponse ? error.error?.detail : null;
  return typeof detail === 'string' ? detail : fallback;
}
