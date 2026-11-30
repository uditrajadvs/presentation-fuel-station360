import { Component, inject, model, signal } from '@angular/core';
import { apiError } from '../../core/api-client';
import { DealerApi } from '../dealer/dealer-api';

@Component({
  selector: 'app-dealer-creation',
  templateUrl: './dealer-creation.html',
  styleUrl: '../../app.css',
})
export class DealerCreation {
  private readonly dealers = inject(DealerApi);
  readonly busy = model(false);
  protected readonly message = signal('');
  protected readonly error = signal('');

  protected async createDealer(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.message.set('');
    this.error.set('');
    const body = Object.fromEntries(new FormData(form));
    const password = form.elements.namedItem('temporaryPassword') as HTMLInputElement;
    const confirmation = form.elements.namedItem('confirmTemporaryPassword') as HTMLInputElement;
    if (password.value !== confirmation.value) {
      this.error.set('The temporary passwords do not match.');
      confirmation.focus();
      return;
    }
    this.busy.set(true);
    try {
      const dealer = await this.dealers.createDealer(body);
      form.reset();
      this.message.set(`Dealer account ${dealer.username} created. The pump profile is in draft.`);
    } catch (error) {
      this.error.set(apiError(error, 'Could not create the dealer account. Try again.'));
    } finally {
      password.value = '';
      confirmation.value = '';
      this.busy.set(false);
    }
  }
}
