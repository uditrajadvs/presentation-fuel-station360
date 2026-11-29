import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

interface ApiStatus {
  api: 'up';
  database: 'up' | 'disabled';
}

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly http = inject(HttpClient);
  protected readonly message = signal('Checking connection…');
  protected readonly checking = signal(false);

  constructor() {
    this.checkStatus();
  }

  protected checkStatus(): void {
    this.checking.set(true);
    this.message.set('Checking connection…');
    this.http.get<ApiStatus>('/api/v1/status').subscribe({
      next: ({ database }) => {
        this.message.set(
          database === 'up' ? 'API and PostgreSQL connected.' : 'API connected. PostgreSQL is disabled.',
        );
        this.checking.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.message.set(
          error.status === 503 ? 'PostgreSQL is unavailable.' : 'Could not reach the API.',
        );
        this.checking.set(false);
      },
    });
  }
}
