import { CurrencyPipe, DatePipe, DecimalPipe, registerLocaleData } from '@angular/common';
import localeEnIn from '@angular/common/locales/en-IN';
import { Component, computed, effect, inject, resource, Signal, signal } from '@angular/core';
import { ROUTER_OUTLET_DATA, RouterLink } from '@angular/router';

import { ApiClient, apiError } from '../../core/api-client';

registerLocaleData(localeEnIn);

interface Bank { id: number; name: string; code: string; lastFour?: string | null; accountHolderName?: string | null; ifsc?: string | null }
interface Tank { id: number; code: string; fuelType: string; capacityLitres: number }
interface References { businessName: string; supplier: string | null; banks: Bank[]; tanks: Tank[] }
interface BankAmount { id: number; amount: number | null }
interface Cash { inHand: number | null; cashOnlyConfirmed: boolean; banks: BankAmount[] }
interface Stock { id: number; litres: number | null; remarks: string }
interface Supplier { amount: number | null; reference: string; remarks: string }
interface Obligation { type: string; amount: number | null; remarks: string }
interface Draft {
  effectiveDate: string | null;
  cash: Cash | null;
  stock: Stock[] | null;
  supplier: Supplier | null;
  obligations: Obligation[] | null;
  completedSteps: number[];
}
interface OpeningView {
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED';
  revision: number;
  businessStatus: string;
  canApprove: boolean;
  references: References;
  draft: Draft;
  submittedAt: string | null;
  approvedAt: string | null;
}

const emptyDraft: Draft = {
  effectiveDate: null, cash: null, stock: null, supplier: null, obligations: null, completedSteps: [],
};
const emptyCash: Cash = { inHand: null, cashOnlyConfirmed: false, banks: [] };
const emptySupplier: Supplier = { amount: null, reference: '', remarks: '' };

@Component({
  imports: [CurrencyPipe, DatePipe, DecimalPipe, RouterLink],
  templateUrl: './opening-balances.html',
  styleUrls: ['./opening-balances.css', './opening-balance-cards.css'],
})
export class OpeningBalances {
  private readonly api = inject(ApiClient);
  protected readonly businessId = inject(ROUTER_OUTLET_DATA) as Signal<number | null>;
  protected readonly setup = resource({
    params: () => this.businessId() ?? undefined,
    loader: ({ params }) => this.api.get<OpeningView>(`businesses/${params}/opening-balances`),
  });
  protected readonly stepTitles = [
    'Cash & Bank Balances', 'Opening Fuel Stock', 'Supplier Advances', 'Liabilities & Receivables', 'Review & Approval',
  ];
  protected readonly liabilityTypes = [
    { code: 'LOAN', label: 'Loan / Borrowing' },
    { code: 'SUPPLIER_OUTSTANDING', label: 'Supplier Outstanding' },
    { code: 'OTHER_LIABILITY', label: 'Other Liability' },
  ];
  protected readonly receivableTypes = [
    { code: 'CUSTOMER_CREDIT', label: 'Customer Credit Outstanding' },
    { code: 'OTHER_RECEIVABLE', label: 'Other Receivables' },
  ];
  protected readonly step = signal(0);
  protected readonly draft = signal<Draft>(emptyDraft);
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');
  protected readonly returning = signal(false);
  protected readonly returnReason = signal('');
  protected readonly view = computed(() => this.setup.hasValue() ? this.setup.value() : undefined);
  protected readonly editable = computed(() => this.view()?.status === 'DRAFT' && this.view()?.businessStatus !== 'ACTIVE');
  protected readonly bankAccountsChanged = computed(() => {
    const view = this.view();
    return view?.status === 'DRAFT' && this.bankReferencesChanged(this.draft(), view.references.banks);
  });
  protected readonly missingSteps = computed(() => this.stepTitles.slice(0, 4)
    .filter((_, index) => !this.draft().completedSteps.includes(index + 1) || (index === 0 && this.bankAccountsChanged())));
  protected readonly progress = computed(() => 4 - this.missingSteps().length + (this.view()?.status === 'APPROVED' ? 1 : 0));
  protected readonly bankTotal = computed(() => this.sum(
    (this.view()?.references.banks ?? []).map((bank) => this.bankAmount(bank.id)), 100,
  ));
  protected readonly stockTotals = computed(() => {
    const totals = new Map<string, number>();
    for (const tank of this.view()?.references.tanks ?? []) {
      const quantity = Math.round((this.tankStock(tank.id)?.litres ?? 0) * 1000);
      totals.set(tank.fuelType, (totals.get(tank.fuelType) ?? 0) + quantity);
    }
    return [...totals].map(([fuel, thousandths]) => ({ fuel, litres: thousandths / 1000 }));
  });
  protected readonly liabilityTotal = computed(() => this.sum(this.liabilityTypes.map((type) => this.obligation(type.code)?.amount), 100));
  protected readonly receivableTotal = computed(() => this.sum(this.receivableTypes.map((type) => this.obligation(type.code)?.amount), 100));
  protected readonly stockTotal = computed(() => this.sum(this.stockTotals().map((total) => total.litres), 1000));

  constructor() {
    effect(() => {
      const view = this.view();
      if (view) this.draft.set(view.draft);
    });
  }

  protected changeStep(step: number): void {
    this.step.set(step);
    this.returning.set(false);
    this.error.set('');
    this.notice.set('');
  }

  protected stepStatus(index: number): string {
    const draft = this.draft();
    if (index === 5) {
      if (this.view()?.status === 'APPROVED') return 'Completed';
      return this.view()?.status === 'SUBMITTED' || this.progress() === 4 ? 'In Progress' : 'Not Started';
    }
    if (index === 1 && this.bankAccountsChanged()) return 'In Progress';
    if (draft.completedSteps.includes(index)) return 'Completed';
    const sections = [draft.cash, draft.stock, draft.supplier, draft.obligations];
    return sections[index - 1] === null ? 'Not Started' : 'In Progress';
  }

  protected setDate(value: string): void {
    this.draft.update((draft) => ({ ...draft, effectiveDate: value || null }));
  }

  protected bankAmount(id: number): number | null {
    return this.draft().cash?.banks.find((bank) => bank.id === id)?.amount ?? null;
  }

  protected tankStock(id: number): Stock | undefined {
    return this.draft().stock?.find((tank) => tank.id === id);
  }

  protected obligation(type: string): Obligation | undefined {
    return this.draft().obligations?.find((item) => item.type === type);
  }

  protected setCash(value: string): void {
    this.setSection(1, { cash: { ...(this.draft().cash ?? emptyCash), inHand: this.number(value) } });
  }

  protected setCashOnly(confirmed: boolean): void {
    this.setSection(1, { cash: { ...(this.draft().cash ?? emptyCash), cashOnlyConfirmed: confirmed } });
  }

  protected setBank(id: number, value: string): void {
    const cash = this.draft().cash ?? emptyCash;
    const banks = cash.banks.filter((bank) => bank.id !== id);
    this.setSection(1, { cash: { ...cash, banks: [...banks, { id, amount: this.number(value) }] } });
  }

  protected setStock(id: number, field: 'litres' | 'remarks', value: string): void {
    const item = this.tankStock(id) ?? { id, litres: null, remarks: '' };
    const next = field === 'litres' ? { ...item, litres: this.number(value) } : { ...item, remarks: value };
    this.setSection(2, { stock: [...(this.draft().stock ?? []).filter((tank) => tank.id !== id), next] });
  }

  protected setSupplier(field: keyof Supplier, value: string): void {
    const supplier = this.draft().supplier ?? emptySupplier;
    const next = field === 'amount' ? { ...supplier, amount: this.number(value) } : { ...supplier, [field]: value };
    this.setSection(3, { supplier: next });
  }

  protected setObligation(type: string, field: 'amount' | 'remarks', value: string): void {
    const item = this.obligation(type) ?? { type, amount: null, remarks: '' };
    const next = field === 'amount' ? { ...item, amount: this.number(value) } : { ...item, remarks: value };
    this.setSection(4, { obligations: [...(this.draft().obligations ?? []).filter((obligation) => obligation.type !== type), next] });
  }

  private setSection(step: number, patch: Partial<Draft>): void {
    this.draft.update((draft) => ({
      ...draft, ...patch, completedSteps: draft.completedSteps.filter((complete) => complete !== step),
    }));
    this.notice.set('');
  }

  private number(value: string): number | null {
    return value === '' ? null : Number(value);
  }

  private sum(amounts: (number | null | undefined)[], scale: number): number {
    return amounts.reduce<number>((total, amount) => total + Math.round((amount ?? 0) * scale), 0) / scale;
  }

  protected async save(advance: boolean): Promise<void> {
    const id = this.businessId();
    const view = this.view();
    const step = this.step();
    if (id === null || !view || this.busy() || !this.editable()) return;
    const draft = this.prepare(view.references, advance ? step : 0);
    this.error.set('');
    this.notice.set('');
    this.busy.set(true);
    try {
      const saved = await this.api.write<OpeningView>('PUT', `businesses/${id}/opening-balances`, {
        revision: view.revision, draft,
      });
      this.setup.set(saved);
      if (advance) this.changeStep(step + 1);
      else this.notice.set('Draft saved.');
    } catch (error) {
      this.error.set(apiError(error, 'Could not save this step. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }

  private prepare(refs: References, completeStep: number): Draft {
    const draft = this.draft();
    const completed = new Set(draft.completedSteps);
    const cash = draft.cash ? { ...draft.cash, banks: refs.banks.map((bank) => ({
      id: bank.id, amount: this.bankAmount(bank.id),
    })) } : null;
    const stock = draft.stock ? refs.tanks.map((tank) =>
      this.tankStock(tank.id) ?? { id: tank.id, litres: null, remarks: '' }) : null;
    if (completed.has(1) && (this.bankReferencesChanged(draft, refs.banks) || cash?.banks.some((bank) => bank.amount === null)
        || (!refs.banks.length && !cash?.cashOnlyConfirmed))) completed.delete(1);
    if (completed.has(2) && (!stock?.length || stock.some((tank) => tank.litres === null))) completed.delete(2);
    if (completeStep > 0 && completeStep < 5) completed.add(completeStep);
    return { ...draft, cash, stock, obligations: draft.obligations ?? (completeStep === 4 ? [] : null),
      completedSteps: [...completed] };
  }

  private bankReferencesChanged(draft: Draft, accounts: Bank[]): boolean {
    if (!draft.completedSteps.includes(1)) return false;
    const savedIds = new Set(draft.cash?.banks.map((bank) => bank.id));
    return savedIds.size !== accounts.length || accounts.some((bank) => !savedIds.has(bank.id));
  }

  protected async transition(action: 'submit' | 'approve' | 'return'): Promise<void> {
    const id = this.businessId();
    const view = this.view();
    if (id === null || !view || this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      let revision = view.revision;
      if (action === 'submit') {
        const saved = await this.api.write<OpeningView>('PUT', `businesses/${id}/opening-balances`, {
          revision, draft: this.prepare(view.references, 0),
        });
        this.setup.set(saved);
        revision = saved.revision;
      }
      const body = action === 'return' ? { revision, reason: this.returnReason().trim() } : { revision };
      const next = await this.api.write<OpeningView>('PUT', `businesses/${id}/opening-balances/${action}`, body);
      this.setup.set(next);
      this.returning.set(false);
      this.returnReason.set('');
      this.notice.set(action === 'submit' ? 'Opening balances submitted for owner approval.'
        : action === 'return' ? 'Returned to draft. Choose a step to correct the figures before resubmitting.'
        : 'Opening balances approved. The business is now active.');
    } catch (error) {
      this.error.set(apiError(error, 'Could not update the approval status. Try again.'));
    } finally {
      this.busy.set(false);
    }
  }
}
