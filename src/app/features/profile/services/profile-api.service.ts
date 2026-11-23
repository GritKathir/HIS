import { inject, Injectable } from '@angular/core';
import type { Observable } from 'rxjs';

import type { StaffUser } from '../../../core/models/user.model';
import { ApiClient } from '../../../core/services/api-client.service';

@Injectable({ providedIn: 'root' })
export class ProfileApiService {
  private readonly api = inject(ApiClient);

  profile(): Observable<StaffUser> {
    return this.api.get<StaffUser>('/profile');
  }

  updateAvatar(avatarUrl: string): Observable<StaffUser> {
    return this.api.put<StaffUser>('/profile/avatar', { avatarUrl });
  }
}
