import { Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

import { workspacePages } from './workspace-pages';

@Component({
  selector: 'app-workspace-sidebar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav aria-label="Workspace navigation">
      @for (page of pages; track page.path) {
        <a [routerLink]="page.path ? ['/workspace', page.path] : ['/workspace']"
          routerLinkActive="current" [routerLinkActiveOptions]="{ exact: true }"
          ariaCurrentWhenActive="page">{{ page.label }}</a>
      }
      <button type="button" [disabled]="busy()" (click)="signOut.emit()">Sign out</button>
    </nav>
  `,
  styles: `
    :host { display: block; background: #08284e; }
    nav { display: flex; flex-direction: column; gap: 0.25rem; padding: 0.75rem; }
    a { padding: 0.65rem 0.8rem; border-radius: 0.45rem; color: #ebf4ff; text-decoration: none; }
    a:hover, .current { background: #155784; color: white; }
    a:focus-visible { outline: 2px solid white; outline-offset: 2px; }
    button { margin-top: 0.5rem; padding: 0.65rem 0.8rem; border: 1px solid #a3bbd8; border-radius: 0.45rem; background: transparent; color: white; font: inherit; text-align: left; cursor: pointer; }
    button:disabled { opacity: 0.65; cursor: wait; }
    @media (max-width: 47rem) {
      nav { flex-flow: row wrap; }
    }
  `,
})
export class WorkspaceSidebar {
  protected readonly pages = workspacePages;
  readonly busy = input.required<boolean>();
  readonly signOut = output<void>();
}
