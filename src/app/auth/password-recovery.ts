import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiError } from '../core/api-client';
import { AuthApi } from './auth-api';

@Component({
  imports: [RouterLink],
  styleUrl: '../app.css',
  templateUrl: './password-recovery.html',
})
export class PasswordRecovery {
  private readonly auth = inject(AuthApi);
  private readonly route = inject(ActivatedRoute);
  protected readonly isReset = this.route.snapshot.routeConfig?.path === 'reset-password';
  protected readonly token = new URLSearchParams(this.route.snapshot.fragment ?? '').get('token');
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');

  protected async submit(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.error.set('');
    const body = Object.fromEntries(new FormData(form));
    if (this.isReset && body['newPassword'] !== body['confirmNewPassword']) {
      this.error.set('The new passwords do not match.');
      return;
    }
    this.busy.set(true);
    try {
      if (this.isReset) {
        await this.auth.resetPassword(body, this.token);
      } else {
        await this.auth.requestPasswordReset(body);
      }
      this.notice.set(this.isReset
        ? 'Password reset. You can now sign in with the new password.'
        : 'If the login ID and email match an active account, you’ll receive a reset link.');
    } catch (error) {
      this.error.set(apiError(error, 'The request failed. Please try again.'));
    } finally {
      if (this.isReset) form.reset();
      this.busy.set(false);
    }
  }
}
