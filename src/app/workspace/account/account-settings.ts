import { Component, inject, input, model, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthApi } from '../../auth/auth-api';
import { apiError } from '../../core/api-client';

@Component({
  selector: 'app-account-settings',
  styleUrls: ['../../app.css', '../dashboard.css'],
  templateUrl: './account-settings.html',
})
export class AccountSettings {
  private readonly auth = inject(AuthApi);
  private readonly router = inject(Router);
  readonly username = input.required<string>();
  readonly busy = model(false);
  protected readonly error = signal('');

  protected async changePassword(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.error.set('');
    const body = Object.fromEntries(new FormData(form));
    if (body['newPassword'] !== body['confirmNewPassword']) {
      this.error.set('The new passwords do not match.');
      return;
    }
    this.busy.set(true);
    try {
      await this.auth.changePassword(body);
      await this.router.navigate(['/login'], { replaceUrl: true, state: { passwordChanged: true } });
    } catch (error) {
      this.error.set(apiError(error, 'Could not change your password. Try again.'));
    } finally {
      form.reset();
      this.busy.set(false);
    }
  }
}
