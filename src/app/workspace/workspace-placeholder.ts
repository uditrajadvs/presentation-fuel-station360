import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  templateUrl: './workspace-placeholder.html',
  styleUrl: './workspace-placeholder.css',
})
export class WorkspacePlaceholder {
  protected readonly title = inject(ActivatedRoute).snapshot.data['label'] as string;
}
