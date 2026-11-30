import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../../core/api-client';

export interface DealerProfile {
  id: number;
  businessName: string;
  dealerCode: string;
  dealerName: string;
  status: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pinCode: string | null;
  contactNumber: string | null;
  email: string | null;
  primaryOmcName: string | null;
}

@Injectable({ providedIn: 'root' })
export class DealerApi {
  private readonly api = inject(ApiClient);

  profile() {
    return this.api.get<DealerProfile>('dealer/profile');
  }

  saveProfile(body: Record<string, FormDataEntryValue>) {
    return this.api.write<DealerProfile>('PUT', 'dealer/profile', body);
  }

  createDealer(body: Record<string, FormDataEntryValue>) {
    return this.api.write<{ username: string }>('POST', 'admin/dealers', body);
  }
}
