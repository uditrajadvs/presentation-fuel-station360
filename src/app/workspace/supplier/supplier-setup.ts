import { Component, inject, resource, Signal, signal } from '@angular/core';
import { ROUTER_OUTLET_DATA } from '@angular/router';
import { ApiClient, apiError } from '../../core/api-client';

interface Supplier {
  id: number | null;
  businessId: number;
  name: string | null;
  code: string | null;
  category: string | null;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  gstin: string | null;
  address: string | null;
  active: boolean;
}

@Component({
  selector: 'app-supplier-setup',
  templateUrl: './supplier-setup.html',
  styleUrl: './supplier-setup.css',
})
export class SupplierSetup {
  private readonly api = inject(ApiClient);
  private readonly businessId = inject(ROUTER_OUTLET_DATA) as Signal<number | null>;
  protected readonly suppliers = resource({
    params: () => this.businessId() ?? undefined,
    loader: async ({ params }) => {
      const [primary, others] = await Promise.all([
        this.api.get<Supplier>(`businesses/${params}/primary-supplier`),
        this.api.get<Supplier[]>(`businesses/${params}/suppliers`),
      ]);
      return { primary, others };
    },
  });
  protected readonly editor = signal<{ primary: boolean; existing: boolean; supplier: Supplier } | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly saved = signal(false);
  protected readonly omcs = [
    { code: 'BPCL', name: 'Bharat Petroleum Corporation Limited', label: 'BPCL – Bharat Petroleum' },
    { code: 'IOCL', name: 'Indian Oil Corporation Limited', label: 'IOCL – Indian Oil' },
    { code: 'HPCL', name: 'Hindustan Petroleum Corporation Limited', label: 'HPCL – Hindustan Petroleum' },
  ];
  protected readonly omcCode = signal('');

  protected knownOmc(supplier: Supplier) {
    const key = (supplier.code || supplier.name)?.trim().toUpperCase();
    return this.omcs.find(({ code, name }) => key === code || key === name.toUpperCase());
  }

  protected open(supplier: Supplier | null, primary: boolean, active?: boolean): void {
    const businessId = this.businessId();
    if (businessId === null || this.saving()) return;
    const entry = supplier ?? {
      id: null, businessId, name: null, code: null, category: null, contactPerson: null,
      phone: null, email: null, gstin: null, address: null, active: true,
    };
    this.error.set('');
    this.saved.set(false);
    const omc = primary ? this.knownOmc(entry) : undefined;
    this.omcCode.set(omc?.code ?? '');
    this.editor.set({
      primary, existing: !!entry.name,
      supplier: { ...entry, code: entry.code ?? omc?.code ?? null, active: active ?? entry.active },
    });
  }

  protected selectOmc(code: string, name: HTMLInputElement, supplierCode: HTMLInputElement): void {
    this.omcCode.set(code);
    const omc = this.omcs.find((entry) => entry.code === code);
    supplierCode.value = code;
    if (omc) name.value = omc.name;
  }

  protected async save(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();
    const editor = this.editor();
    if (!editor || this.saving() || editor.supplier.businessId !== this.businessId() || !form.reportValidity()) return;
    const { businessId, id } = editor.supplier;
    const fields = new FormData(form);
    const field = (name: string) => String(fields.get(name) ?? '').trim() || null;
    this.error.set('');
    this.saving.set(true);
    try {
      const root = `businesses/${businessId}`;
      const path = editor.primary ? `${root}/primary-supplier` : `${root}/suppliers${id === null ? '' : '/' + id}`;
      await this.api.write(editor.primary || id !== null ? 'PUT' : 'POST', path, {
        name: field('name'), code: field('code'), category: field('category'), contactPerson: field('contactPerson'),
        phone: field('phone'), email: field('email'), gstin: field('gstin'), address: field('address'),
        active: fields.has('active'),
      });
      if (this.businessId() === businessId) {
        this.editor.set(null);
        this.suppliers.reload();
        this.saved.set(true);
      }
    } catch (error) {
      this.error.set(apiError(error, 'Could not save supplier details. Check your entries and try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
