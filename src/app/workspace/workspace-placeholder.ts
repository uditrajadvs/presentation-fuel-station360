import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  template: `
    <section aria-labelledby="module-heading">
      <h2 id="module-heading">{{ title }}</h2>
      <p>This module isn’t available yet.</p>
    </section>
  `,
  styles: `
    :host { display: block; grid-column: 1 / -1; }
    section { padding: 1.5rem; border: 1px solid #c4d5e9; border-radius: 0.75rem; background: white; }
    h2 { margin: 0; }
    p { margin-bottom: 0; color: #415979; }
  `,
})
export class WorkspacePlaceholder {
  protected readonly title = inject(ActivatedRoute).snapshot.data['label'] as string;
}
