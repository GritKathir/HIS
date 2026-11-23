import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { NetworkService } from '../../../core/services/network.service';

@Component({
  selector: 'app-offline-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (!online()) {
      <p class="his-offline" role="status">
        You are offline. Saved screens stay available, and live ward data will not refresh.
      </p>
    }
  `,
})
export class OfflineBannerComponent {
  readonly online = inject(NetworkService).online;
}
