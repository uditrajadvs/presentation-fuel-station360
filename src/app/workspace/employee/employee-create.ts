import { Component, computed, inject, Signal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ROUTER_OUTLET_DATA, Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, from, map, of, startWith, switchMap } from 'rxjs';

import { ApiClient, apiError } from '../../core/api-client';

interface EmployeeRole {
  code: string;
  name: string;
  description: string | null;
}

interface EmployeeDetails {
  username: string;
  displayName: string;
  contactNumber: string | null;
  roleCode: string;
  active: boolean;
}

type FormState =
  | { status: 'loading' | 'no-business' | 'error' }
  | { status: 'loaded'; roles: EmployeeRole[]; employee: EmployeeDetails | null };

@Component({
  imports: [RouterLink],
  templateUrl: './employee-create.html',
  styleUrl: './employee-create.css',
})
export class EmployeeCreate {
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly businessId = inject(ROUTER_OUTLET_DATA) as Signal<number | null>;
  private readonly roleCode = signal<string | null>(null);
  private readonly employeeId = toSignal(this.route.paramMap.pipe(map((params) => params.get('employeeId'))),
    { requireSync: true });
  protected readonly editing = computed(() => this.employeeId() !== null);
  protected readonly title = computed(() => this.editing() ? 'Edit Employee' : 'Add Employee');
  protected readonly saving = signal(false);
  protected readonly error = signal('');
  protected readonly formState = toSignal(combineLatest([
    toObservable(this.businessId), toObservable(this.employeeId),
  ]).pipe(
    switchMap(([id, employeeId]) => {
      this.roleCode.set(null);
      this.error.set('');
      if (id === null) return of<FormState>({ status: 'no-business' });
      const base = `businesses/${id}/employees`;
      return from(Promise.all([
        this.api.get<EmployeeRole[]>(`${base}/roles`),
        employeeId === null ? Promise.resolve(null) : this.api.get<EmployeeDetails>(`${base}/${employeeId}`),
      ])).pipe(
        map(([roles, employee]): FormState => ({ status: 'loaded', roles, employee })),
        catchError(() => of<FormState>({ status: 'error' })),
        startWith<FormState>({ status: 'loading' }),
      );
    }),
  ), { initialValue: { status: 'loading' } as FormState });
  protected readonly selectedRole = computed(() => {
    const state = this.formState();
    if (state.status !== 'loaded') return undefined;
    const code = this.roleCode() ?? state.employee?.roleCode;
    return state.roles.find((role) => role.code === code);
  });

  protected selectRole(code: string): void {
    this.roleCode.set(code);
  }

  protected async save(event: Event, form: HTMLFormElement): Promise<void> {
    event.preventDefault();
    const id = this.businessId();
    const employeeId = this.employeeId();
    if (id === null || this.saving()) return;
    const data = new FormData(form);
    const body = { ...Object.fromEntries(data), active: data.has('active') };
    if (employeeId === null && data.get('temporaryPassword') !== data.get('confirmTemporaryPassword')) {
      this.error.set('The temporary passwords do not match.');
      return;
    }
    this.error.set('');
    this.saving.set(true);
    try {
      const base = `businesses/${id}/employees`;
      if (employeeId === null) {
        await this.api.write<{ id: number }>('POST', base, body);
      } else {
        await this.api.write<void>('PUT', `${base}/${employeeId}`, body);
      }
      await this.router.navigate(['/workspace/employees']);
    } catch (error) {
      this.error.set(apiError(error, 'Could not save the employee. Try again.'));
    } finally {
      this.saving.set(false);
    }
  }
}
