import { Component, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { workspacePages } from './workspace-pages';

@Component({
  selector: 'app-workspace-sidebar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './workspace-sidebar.html',
  styleUrl: './workspace-sidebar.css',
})
export class WorkspaceSidebar {
  protected readonly sections = workspacePages.filter(({ path }) => path && path !== 'employees');
  readonly hasProfile = input.required<boolean>();
  readonly profileOpen = input.required<boolean>();
}
