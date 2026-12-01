import { Component, effect, inject, input, signal } from '@angular/core';
import { PRIMARY_OUTLET, Router, RouterLink, RouterLinkActive } from '@angular/router';

import { workspacePages } from './workspace-pages';

@Component({
  selector: 'app-workspace-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './workspace-sidebar.html',
  styleUrl: './workspace-sidebar.css',
})
export class WorkspaceSidebar {
  private readonly router = inject(Router);
  private readonly setupPaths = new Set(['employees', 'role-permissions', 'supplier', 'tanks', 'dispensers-nozzles', 'bank-accounts']);
  protected readonly sections = workspacePages.filter(({ path }) => path && path !== 'employees');
  protected readonly setupOpen = signal(true);
  readonly hasProfile = input.required<boolean>();
  readonly profileOpen = input.required<boolean>();
  readonly centralAdmin = input(false);
  readonly allowOpeningBalances = input(false);

  constructor() {
    effect(() => {
      const url = this.router.lastSuccessfulNavigation()?.finalUrl;
      const section = url?.root.children[PRIMARY_OUTLET]?.segments[1]?.path;
      if (this.profileOpen() || (section && this.setupPaths.has(section))) {
        this.setupOpen.set(true);
      }
    });
  }
}
