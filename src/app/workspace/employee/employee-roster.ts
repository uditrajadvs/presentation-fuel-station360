import { HttpErrorResponse } from '@angular/common/http';
import { TitleCasePipe } from '@angular/common';
import { Component, computed, inject, Signal, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ROUTER_OUTLET_DATA, RouterLink } from '@angular/router';
import { catchError, from, map, of, startWith, switchMap } from 'rxjs';

import { ApiClient } from '../../core/api-client';

interface Employee {
  id: number;
  username: string;
  displayName: string;
  status: string;
  roles: string | null;
  contactNumber: string | null;
  editable: boolean;
}

type RosterState =
  | { status: 'no-business' | 'loading' | 'unavailable' | 'error' }
  | { status: 'loaded'; employees: Employee[] };

@Component({
  imports: [RouterLink, TitleCasePipe],
  templateUrl: './employee-roster.html',
  styleUrl: './employee-roster.css',
})
export class EmployeeRoster {
  private readonly api = inject(ApiClient);
  private readonly businessId = inject(ROUTER_OUTLET_DATA) as Signal<number | null>;

  protected readonly roster = toSignal(toObservable(this.businessId).pipe(
    switchMap((businessId) => {
      if (businessId === null) {
        return of<RosterState>({ status: 'no-business' });
      }
      return from(this.api.get<Employee[]>(`businesses/${businessId}/employees`)).pipe(
        map((employees): RosterState => ({ status: 'loaded', employees })),
        catchError((error: unknown) => of<RosterState>({
          status: error instanceof HttpErrorResponse && error.status === 404 ? 'unavailable' : 'error',
        })),
        startWith<RosterState>({ status: 'loading' }),
      );
    }),
  ), { initialValue: { status: 'loading' } as RosterState });

  protected readonly search = signal('');
  protected readonly role = signal('');
  private readonly requestedPage = signal(1);
  private readonly pageSize = 10;
  private readonly employees = computed(() => {
    const state = this.roster();
    return state.status === 'loaded' ? state.employees : [];
  });
  protected readonly roles = computed(() =>
    [...new Set(this.employees().flatMap((employee) => this.employeeRoles(employee)))]
      .sort((left, right) => left.localeCompare(right)),
  );
  private readonly filtered = computed(() => {
    const search = this.search().trim().toLowerCase();
    const role = this.role();
    return this.employees().filter((employee) =>
      (!role || this.employeeRoles(employee).includes(role)) &&
      [employee.displayName, employee.username, employee.roles ?? 'Unassigned']
        .some((value) => value.toLowerCase().includes(search)),
    );
  });
  protected readonly count = computed(() => this.filtered().length);
  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.count() / this.pageSize)));
  protected readonly page = computed(() => Math.min(this.requestedPage(), this.pageCount()));
  protected readonly first = computed(() => (this.page() - 1) * this.pageSize);
  protected readonly last = computed(() => Math.min(this.first() + this.pageSize, this.count()));
  protected readonly visibleEmployees = computed(() => this.filtered().slice(this.first(), this.last()));

  protected setSearch(value: string): void {
    this.search.set(value);
    this.requestedPage.set(1);
  }

  protected setRole(value: string): void {
    this.role.set(value);
    this.requestedPage.set(1);
  }

  protected movePage(step: number): void {
    this.requestedPage.set(Math.max(1, Math.min(this.pageCount(), this.page() + step)));
  }

  protected initials(name: string): string {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase();
  }

  private employeeRoles(employee: Employee): string[] {
    return employee.roles?.split(', ') ?? ['Unassigned'];
  }
}
