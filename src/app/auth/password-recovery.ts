import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { apiError } from '../core/api-client';
import { AuthApi } from './auth-api';

@Component({
  imports: [RouterLink],
  styleUrl: '../app.css',
  template: `
    <main>
      <h1>FuelStation360</h1>
      <section aria-labelledby="recovery-heading">
        <h2 id="recovery-heading">{{ isReset ? 'Reset password' : 'Forgot password?' }}</h2>
        @if (notice()) {
          <p role="status">{{ notice() }}</p>
        } @else if (isReset && !token) {
          <p role="alert">This reset link is incomplete.</p>
          <p><a routerLink="/forgot-password">Request a new link</a></p>
        } @else {
          <form #recoveryForm (submit)="submit($event, recoveryForm)" method="post">
            @if (isReset) {
              <label for="reset-password">New password</label>
              <input id="reset-password" name="newPassword" type="password" autocomplete="new-password" minlength="8" maxlength="72" required />
              <label for="reset-confirmation">Confirm new password</label>
              <input id="reset-confirmation" name="confirmNewPassword" type="password" autocomplete="new-password" minlength="8" maxlength="72" required />
            } @else {
              <label for="recovery-login">Login ID</label>
              <input id="recovery-login" name="username" autocomplete="username" maxlength="100" required />
              <label for="recovery-email">Registered email</label>
              <input id="recovery-email" name="email" type="email" autocomplete="email" maxlength="150" required />
            }
            <button type="submit" [disabled]="busy()">{{ isReset ? 'Reset password' : 'Send reset link' }}</button>
          </form>
          @if (error()) {
            <p role="alert">{{ error() }}</p>
          }
          @if (isReset) {
            <p><a routerLink="/forgot-password">Request a new link</a></p>
          }
        }
        <p><a routerLink="/login">Back to sign-in</a></p>
      </section>
    </main>
  `,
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
