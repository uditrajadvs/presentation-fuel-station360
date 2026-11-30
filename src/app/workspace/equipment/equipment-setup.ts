import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, resource, Signal, signal } from '@angular/core';
import { ActivatedRoute, ROUTER_OUTLET_DATA, RouterLink } from '@angular/router';

import { ApiClient, apiError } from '../../core/api-client';

interface Product { id: number; name: string }
interface Tank { id: number; code: string; productId: number; capacityLitres: number; active: boolean }
interface Dispenser { id: number; code: string; nozzleCount: number }
interface Nozzle { id: number; code: string; dispenserId: number | null; productId: number; tankId: number }
interface Configuration { products: Product[]; tanks: Tank[]; dispensers: Dispenser[]; nozzles: Nozzle[] }

type Editor =
  | { kind: 'tanks'; record: Tank | null }
  | { kind: 'dispensers'; record: Dispenser | null }
  | { kind: 'nozzles'; record: Nozzle | null };

@Component({
  imports: [DecimalPipe, NgTemplateOutlet, RouterLink],
  templateUrl: './equipment-setup.html',
  styleUrls: ['./equipment-setup.css', './equipment-tanks.css', './equipment-editor.css'],
})
export class EquipmentSetup {
  private readonly api = inject(ApiClient);
  protected readonly businessId = inject(ROUTER_OUTLET_DATA) as Signal<number | null>;
  protected readonly tankPage = inject(ActivatedRoute).snapshot.data['tankPage'] === true;
  protected readonly configuration = resource({
    params: () => this.businessId() ?? undefined,
    loader: ({ params }) => this.api.get<Configuration>(`businesses/${params}/equipment`),
  });
  protected readonly editor = signal<Editor | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly feedback = signal('');
  private readonly productId = signal(0);
  protected readonly selectedTankId = signal(0);
  protected readonly tankColors = computed(() =>
    new Map((this.configuration.value()?.tanks ?? []).map((tank, index) => [tank.id, index % 4])),
  );
  protected readonly nozzleCodesByTank = computed(() => {
    const byTank = new Map<number, string[]>();
    for (const nozzle of this.configuration.value()?.nozzles ?? []) {
      const codes = byTank.get(nozzle.tankId) ?? [];
      codes.push(nozzle.code);
      byTank.set(nozzle.tankId, codes);
    }
    return byTank;
  });
  protected readonly matchingTanks = computed(() => {
    const editor = this.editor();
    const original = editor?.kind === 'nozzles' ? editor.record : null;
    return this.configuration.value()?.tanks.filter((tank) =>
      tank.productId === this.productId() && (tank.active || tank.id === original?.tankId),
    ) ?? [];
  });

  protected productName(config: Configuration, id: number): string {
    return config.products.find((product) => product.id === id)?.name ?? '';
  }

  protected equipmentLabel(kind: Editor['kind']): string {
    return kind === 'tanks' ? 'Tank' : kind === 'dispensers' ? 'Dispenser' : 'Nozzle';
  }

  protected dispenserCode(config: Configuration, id: number | null): string {
    return config.dispensers.find((dispenser) => dispenser.id === id)?.code ?? 'Unassigned';
  }

  protected tankLabel(config: Configuration, id: number): string {
    const tank = config.tanks.find((candidate) => candidate.id === id);
    return tank?.code ?? '';
  }

  protected tankIsActive(config: Configuration, id: number): boolean {
    return config.tanks.some((tank) => tank.id === id && tank.active);
  }

  protected hasActiveTanks(config: Configuration): boolean {
    return config.tanks.some((tank) => tank.active);
  }

  protected open(editor: Editor): void {
    this.editor.set(editor);
    this.error.set('');
    this.feedback.set('');
    this.productId.set(editor.kind === 'nozzles' ? editor.record?.productId ?? 0 : 0);
    this.selectedTankId.set(editor.kind === 'nozzles' ? editor.record?.tankId ?? 0 : 0);
  }

  protected selectFuel(value: string): void {
    this.productId.set(Number(value));
    this.selectedTankId.set(0);
  }

  protected async save(event: Event, form: HTMLFormElement, editor: Editor): Promise<void> {
    event.preventDefault();
    const businessId = this.businessId();
    if (businessId === null || this.saving()) return;
    const fields = new FormData(form);
    const code = String(fields.get('code') ?? '').trim();
    let body: object = { code };
    if (editor.kind === 'tanks') {
      body = { code, productId: Number(fields.get('productId')),
        capacityLitres: Number(fields.get('capacityLitres')), active: fields.has('active') };
    } else if (editor.kind === 'nozzles') {
      body = { code, productId: Number(fields.get('productId')),
        dispenserId: Number(fields.get('dispenserId')) || null, tankId: Number(fields.get('tankId')) };
    }

    const endpoint = `businesses/${businessId}/equipment/${editor.kind}`;
    this.error.set('');
    this.saving.set(true);
    try {
      await this.api.write<void>(
        editor.record ? 'PUT' : 'POST', editor.record ? `${endpoint}/${editor.record.id}` : endpoint, body,
      );
      this.editor.set(null);
      this.feedback.set(`${this.equipmentLabel(editor.kind)} saved.`);
      this.configuration.reload();
    } catch (error) {
      this.error.set(apiError(error, 'Could not save the equipment. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
