import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthApi, LoginMode } from './auth-api';

@Component({
  imports: [RouterLink],
  styleUrls: ['../app.css', './login.css'],
  templateUrl: './login.html',
})
export class Login {
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);
  protected readonly loginMode = signal<LoginMode>('other');
  protected readonly showPassword = signal(false);
  protected readonly sessionBusy = signal(true);
  protected readonly sessionError = signal('');
  protected readonly sessionNotice = signal(
    (inject(Location).getState() as { passwordChanged?: boolean } | null)?.passwordChanged
      ? 'Password changed. Sign in with your new password.'
      : '',
  );

  constructor() {
    void this.restoreSession();
  }

  private async restoreSession(): Promise<void> {
    try {
      await this.auth.identity();
      await this.router.navigate(['/workspace'], { replaceUrl: true });
    } catch (error) {
      if (!(error instanceof HttpErrorResponse && error.status === 401)) {
        this.sessionError.set('Could not load the session. Refresh to try again.');
      }
    } finally {
      this.sessionBusy.set(false);
    }
  }

  protected async signIn(event: Event, username: string, passwordInput: HTMLInputElement): Promise<void> {
    event.preventDefault();
    if (this.sessionBusy()) return;
    const password = passwordInput.value;
    passwordInput.value = '';
    this.showPassword.set(false);
    this.sessionBusy.set(true);
    this.sessionError.set('');
    this.sessionNotice.set('');
    try {
      await this.auth.signIn(username, password, this.loginMode());
      await this.router.navigate(['/workspace'], { replaceUrl: true });
    } catch (error) {
      this.sessionError.set(
        error instanceof HttpErrorResponse && error.status === 401
          ? 'Sign-in failed. Check the account type, login ID, and password.'
          : 'Could not sign in. Try again.',
      );
    } finally {
      this.sessionBusy.set(false);
    }
  }
}
