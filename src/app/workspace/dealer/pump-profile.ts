import { Component, computed, inject, input, model, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { apiError } from '../../core/api-client';
import { DealerApi, DealerProfile } from './dealer-api';

@Component({
  selector: 'app-pump-profile',
  imports: [RouterLink],
  styleUrls: ['../../app.css', '../dashboard.css', './pump-profile.css'],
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
  protected readonly photoError = signal('');
  private readonly chosenPhoto = signal<string | null>(null);
  protected readonly photo = computed(() => this.chosenPhoto() ?? this.readPhoto());
  protected readonly mailingAddress = computed(() => {
    const profile = this.profile();
    const region = [profile.state, profile.pinCode].filter(Boolean).join(' ');
    return [profile.address, profile.city, region].filter(Boolean).join(', ');
  });

  private photoKey(): string {
    return `fuel360:business-photo:${this.profile().id}`;
  }

  private readPhoto(): string | null {
    try {
      return localStorage.getItem(this.photoKey());
    } catch {
      return null;
    }
  }

  protected changePhoto(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.photoError.set('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1024 * 1024) {
      this.photoError.set('Choose a JPEG, PNG or WebP image up to 1 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => this.photoError.set('Could not read the photo. Try another file.');
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      try {
        localStorage.setItem(this.photoKey(), reader.result);
        this.chosenPhoto.set(reader.result);
      } catch {
        this.photoError.set('This browser could not save the photo.');
      }
    };
    reader.readAsDataURL(file);
  }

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
