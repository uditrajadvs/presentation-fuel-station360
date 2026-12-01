import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';

import { AuthApi, Identity } from '../auth/auth-api';
import { ApiClient } from '../core/api-client';
import { AccountSettings } from './account/account-settings';
import { DealerCreation } from './admin/dealer-creation';
import { DealerApi, DealerProfile } from './dealer/dealer-api';
import { PumpProfile } from './dealer/pump-profile';
import { WorkspaceSidebar } from './workspace-sidebar';

interface Business {
  id: number;
  code: string;
  name: string;
}

@Component({
  imports: [RouterLink, RouterOutlet, WorkspaceSidebar, AccountSettings, DealerCreation, PumpProfile],
  styleUrls: ['../app.css', './dashboard.css'],
  templateUrl: './workspace-shell.html',
})
export class WorkspaceShell {
  private readonly auth = inject(AuthApi);
  private readonly api = inject(ApiClient);
  private readonly dealers = inject(DealerApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly hasWorkspaceSection = toSignal(this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    map(() => this.route.firstChild !== null),
  ), { initialValue: this.route.firstChild !== null });
  protected readonly openingBalanceRoute = toSignal(this.router.events.pipe(
    filter((event) => event instanceof NavigationEnd),
    map(() => this.route.firstChild?.snapshot?.routeConfig?.path === 'opening-balances'),
  ), { initialValue: this.route.firstChild?.snapshot?.routeConfig?.path === 'opening-balances' });
  protected readonly profileMode = toSignal(this.route.queryParamMap.pipe(
    map((params) => {
      const mode = params.get('profile');
      return mode === 'view' || mode === 'edit' ? mode : null;
    }),
  ), { initialValue: null });
  protected readonly identity = signal<Identity | null>(null);
  protected readonly businesses = signal<Business[]>([]);
  protected readonly selectedBusiness = signal<Business | null>(null);
  protected readonly dealerProfile = signal<DealerProfile | null>(null);
  protected readonly sessionBusy = signal(true);
  protected readonly actionBusy = signal(false);
  protected readonly navigationOpen = signal(true);
  protected readonly sessionError = signal('');

  constructor() {
    void this.restoreSession();
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      takeUntilDestroyed(),
    ).subscribe(() => {
      if (!this.route.firstChild && this.dealerProfile()) {
        void this.loadDealerProfile().catch(() => this.sessionError.set('Could not refresh the pump profile.'));
      }
    });
  }

  private async restoreSession(): Promise<void> {
    try {
      const account = await this.auth.identity();
      const businesses = await this.api.get<Business[]>('businesses');
      if (account.userType === 'BUSINESS_USER') {
        await this.loadDealerProfile();
      }
      this.businesses.set(businesses);
      this.selectedBusiness.set(businesses.length === 1 ? businesses[0] : null);
      this.identity.set(account);
      if (this.hasWorkspaceSection() && account.userType !== 'BUSINESS_USER'
          && !(account.userType === 'CENTRAL_ADMIN' && this.openingBalanceRoute())) {
        await this.router.navigate(['/workspace'], { replaceUrl: true });
      }
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        await this.router.navigate(['/login'], { replaceUrl: true });
      } else {
        this.sessionError.set('Could not load the session. Refresh to try again.');
      }
    } finally {
      this.sessionBusy.set(false);
    }
  }

  private async loadDealerProfile(): Promise<void> {
    try {
      this.dealerProfile.set(await this.dealers.profile());
    } catch (error) {
      if (!(error instanceof HttpErrorResponse && error.status === 403)) throw error;
    }
  }

  protected selectBusiness(value: string): void {
    this.selectedBusiness.set(this.businesses().find((business) => String(business.id) === value) ?? null);
  }

  protected async signOut(): Promise<void> {
    if (this.sessionBusy() || this.actionBusy()) return;
    this.sessionBusy.set(true);
    this.sessionError.set('');
    try {
      await this.auth.signOut();
      await this.router.navigate(['/login'], { replaceUrl: true });
    } catch {
      this.sessionError.set('Could not sign out. Try again.');
    } finally {
      this.sessionBusy.set(false);
    }
  }
}
