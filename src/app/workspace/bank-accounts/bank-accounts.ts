import { Component, computed, inject, resource, Signal, signal } from '@angular/core';
import { ROUTER_OUTLET_DATA, RouterLink } from '@angular/router';

import { ApiClient, apiError } from '../../core/api-client';

interface Account {
  id: number;
  bankName: string;
  accountHolderName: string | null;
  accountType: 'CURRENT' | 'SAVINGS' | 'OTHER' | null;
  lastFour: string | null;
  ifsc: string | null;
  branchName: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  numberConfigured: boolean;
}

@Component({
  imports: [RouterLink],
  templateUrl: './bank-accounts.html',
  styleUrl: './bank-accounts.css',
})
export class BankAccounts {
  private readonly api = inject(ApiClient);
  protected readonly businessId = inject(ROUTER_OUTLET_DATA) as Signal<number | null>;
  protected readonly accounts = resource({
    params: () => this.businessId() ?? undefined,
    loader: ({ params }) => this.api.get<Account[]>(`businesses/${params}/bank-accounts`),
  });
  protected readonly activeCount = computed(() => this.accounts.hasValue()
    ? this.accounts.value().filter((account) => account.status === 'ACTIVE').length : 0);
  protected readonly editor = signal<{ account: Account | null; businessId: number } | null>(null);
  protected readonly details = signal<Account | null>(null);
  protected readonly pendingDeactivate = signal<Account | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly feedback = signal('');

  protected open(account: Account | null): void {
    const businessId = this.businessId();
    if (businessId === null) return;
    this.resetMessages();
    this.details.set(null);
    this.editor.set({ account, businessId });
  }

  protected async viewAccount(account: Account): Promise<void> {
    const businessId = this.businessId();
    if (businessId === null || this.saving()) return;
    this.resetMessages();
    this.saving.set(true);
    try {
      const details = await this.api.get<Account>(`businesses/${businessId}/bank-accounts/${account.id}`);
      if (businessId === this.businessId()) this.details.set(details);
    } catch (error) {
      this.error.set(apiError(error, 'Could not load the bank account.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected accountType(type: Account['accountType']): string {
    if (type === 'CURRENT') return 'Current Account';
    if (type === 'SAVINGS') return 'Savings Account';
    return type === 'OTHER' ? 'Other Account' : 'Account Type Pending';
  }

  protected masked(account: Account): string {
    return account.lastFour ? `•••• •••• ${account.lastFour}` : 'Account ending unavailable';
  }

  protected confirmDeactivate(account: Account, dialog: HTMLDialogElement): void {
    this.resetMessages();
    this.pendingDeactivate.set(account);
    dialog.showModal();
  }

  protected async changeStatus(account: Account, active: boolean, dialog?: HTMLDialogElement): Promise<void> {
    const businessId = this.businessId();
    if (businessId === null || this.saving()) return;
    this.resetMessages();
    this.saving.set(true);
    try {
      await this.api.write<void>('PATCH',
        `businesses/${businessId}/bank-accounts/${account.id}/${active ? 'activate' : 'deactivate'}`, null);
      this.details.set(null);
      dialog?.close();
      this.feedback.set(active ? 'Bank account reactivated.' : 'Bank account deactivated.');
      this.accounts.reload();
    } catch (error) {
      this.error.set(apiError(error, 'Could not change the account status. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  protected async save(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();
    const editor = this.editor();
    if (!editor || this.saving() || editor.businessId !== this.businessId()) return;
    const fields = Object.fromEntries(new FormData(form));
    this.resetMessages();
    if (fields['accountNumber'] !== fields['confirmAccountNumber']) {
      this.error.set('The account numbers must match.');
      return;
    }
    const base = `businesses/${editor.businessId}/bank-accounts`;
    this.saving.set(true);
    try {
      await this.api.write<void>(editor.account ? 'PUT' : 'POST',
        editor.account ? `${base}/${editor.account.id}` : base, fields);
      this.editor.set(null);
      this.feedback.set('Bank account saved.');
      this.accounts.reload();
    } catch (error) {
      this.error.set(apiError(error, 'Could not save the bank account. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }

  private resetMessages(): void {
    this.error.set('');
    this.feedback.set('');
  }
}
