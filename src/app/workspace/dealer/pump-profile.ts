import { Component, inject, input, model, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiError } from '../../core/api-client';
import { DealerApi, DealerProfile } from './dealer-api';

@Component({
  selector: 'app-pump-profile',
  imports: [RouterLink],
  styleUrls: ['../../app.css', '../dashboard.css'],
  styles: ':host { display: block; grid-column: 1 / -1; }',
  templateUrl: './pump-profile.html',
})
export class PumpProfile {
  private readonly dealers = inject(DealerApi);
  private readonly router = inject(Router);
  readonly profile = input.required<DealerProfile>();
  readonly mode = input.required<'view' | 'edit'>();
  readonly busy = model(false);
  readonly saved = output<DealerProfile>();
  protected readonly message = signal('');
  protected readonly error = signal('');

  protected async save(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();
    if (this.busy()) return;
    this.message.set('');
    this.error.set('');
    this.busy.set(true);
    try {
      const profile = await this.dealers.saveProfile(Object.fromEntries(new FormData(form)));
      this.saved.emit(profile);
      this.message.set('Pump profile saved.');
      await this.router.navigate(['/workspace'], { queryParams: { profile: 'view' } });
    } catch (error) {
      this.error.set(apiError(error, 'Could not save the pump profile. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
