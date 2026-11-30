import { Component, computed, inject, resource, Signal, signal } from '@angular/core';
import { ROUTER_OUTLET_DATA, RouterLink } from '@angular/router';

import { ApiClient, apiError } from '../../core/api-client';

interface StaffRole { code: string; name: string }
interface Permission { code: string; module: string; name: string }
interface Grant { roleCode: string; permissionCode: string }
interface PermissionConfiguration { roles: StaffRole[]; permissions: Permission[]; grants: Grant[] }

@Component({
  imports: [RouterLink],
  templateUrl: './role-permissions.html',
  styleUrl: './role-permissions.css',
})
export class RolePermissions {
  private readonly api = inject(ApiClient);
  protected readonly businessId = inject(ROUTER_OUTLET_DATA) as Signal<number | null>;
  protected readonly configuration = resource({
    params: () => this.businessId() ?? undefined,
    loader: ({ params }) => this.api.get<PermissionConfiguration>(`businesses/${params}/role-permissions`),
  });
  private readonly roleCode = signal('');
  private readonly drafts = signal(new Map<string, Set<string>>());
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly feedback = signal('');

  private readonly config = computed(() =>
    this.configuration.hasValue() ? this.configuration.value() : undefined,
  );
  protected readonly roles = computed(() => this.config()?.roles ?? []);
  protected readonly role = computed(() =>
    this.roles().find((role) => role.code === this.roleCode()) ?? this.roles()[0],
  );
  protected readonly permissions = computed(() => this.config()?.permissions ?? []);
  protected readonly groups = computed(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of this.permissions()) {
      const items = groups.get(permission.module) ?? [];
      items.push(permission);
      groups.set(permission.module, items);
    }
    return [...groups.entries()];
  });
  private readonly saved = computed(() => new Set(this.config()?.grants
    .filter((grant) => grant.roleCode === this.role()?.code)
    .map((grant) => grant.permissionCode)));
  protected readonly selected = computed(() => this.drafts().get(this.draftKey()) ?? this.saved());
  protected readonly changed = computed(() => this.selected().size !== this.saved().size
    || [...this.selected()].some((code) => !this.saved().has(code)));

  private draftKey(): string {
    return `${this.businessId()}:${this.role()?.code}`;
  }

  protected chooseRole(role: StaffRole): void {
    this.roleCode.set(role.code);
    this.error.set('');
    this.feedback.set('');
  }

  protected selectionCount(permissions: Permission[]): number {
    return permissions.filter((permission) => this.selected().has(permission.code)).length;
  }

  protected toggle(codes: string[], enabled: boolean): void {
    const selected = new Set(this.selected());
    for (const code of codes) {
      if (enabled) selected.add(code);
      else selected.delete(code);
    }
    this.drafts.update((drafts) => new Map(drafts).set(this.draftKey(), selected));
    this.error.set('');
    this.feedback.set('');
  }

  protected toggleGroup(permissions: Permission[], enabled: boolean): void {
    this.toggle(permissions.map((permission) => permission.code), enabled);
  }

  protected reset(): void {
    this.discardDraft(this.draftKey());
    this.error.set('');
    this.feedback.set('');
  }

  private discardDraft(key: string): void {
    this.drafts.update((drafts) => {
      const next = new Map(drafts);
      next.delete(key);
      return next;
    });
  }

  protected async save(): Promise<void> {
    const id = this.businessId();
    const role = this.role();
    if (id === null || !role || !this.changed() || this.saving()) return;
    const codes = [...this.selected()];
    const key = this.draftKey();
    this.saving.set(true);
    this.error.set('');
    this.feedback.set('');
    try {
      await this.api.write<void>('PUT', `businesses/${id}/role-permissions/${role.code}`, { permissionCodes: codes });
      const config = this.config();
      if (this.businessId() === id && config) {
        const otherGrants = config.grants.filter((grant) => grant.roleCode !== role.code);
        this.configuration.set({ ...config, grants: [
          ...otherGrants, ...codes.map((permissionCode) => ({ roleCode: role.code, permissionCode })),
        ] });
        this.feedback.set(`Permissions saved for ${role.name}.`);
      }
      this.discardDraft(key);
    } catch (error) {
      this.error.set(apiError(error, 'Could not save permissions. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
