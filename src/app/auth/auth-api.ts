import { HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../core/api-client';

export interface Identity {
  username: string;
  userType: 'APPLICATION_ADMIN' | 'CENTRAL_ADMIN' | 'BUSINESS_USER';
  displayName: string;
}

export type LoginMode = 'admin' | 'other';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly api = inject(ApiClient);

  identity() {
    return this.api.get<Identity>('auth/me');
  }

  signIn(username: string, password: string, mode: LoginMode) {
    const body = new HttpParams().set('username', username).set('password', password).set('loginMode', mode);
    return this.api.write<void>('POST', 'auth/login', body);
  }

  signOut() {
    return this.api.write<void>('POST', 'auth/logout', null);
  }

  changePassword(body: Record<string, FormDataEntryValue>) {
    return this.api.write<void>('POST', 'auth/password', body);
  }

  requestPasswordReset(body: Record<string, FormDataEntryValue>) {
    return this.api.write<void>('POST', 'auth/password/forgot', body);
  }

  resetPassword(body: Record<string, FormDataEntryValue>, token: string | null) {
    return this.api.write<void>('POST', 'auth/password/reset', { ...body, token });
  }
}
