import { inject, Injectable } from '@angular/core';

import { AuthService } from './auth.service';
import { DeepLinkService } from './native/deep-link.service';
import { PlatformService } from './native/platform.service';
import { PushNotificationService } from './native/push-notification.service';
import { NetworkService } from './network.service';
import { ThemeService } from './theme.service';

@Injectable({ providedIn: 'root' })
export class AppStartup {
  private readonly auth = inject(AuthService);
  private readonly theme = inject(ThemeService);
  private readonly network = inject(NetworkService);
  private readonly platform = inject(PlatformService);
  private readonly deepLink = inject(DeepLinkService);
  private readonly push = inject(PushNotificationService);

  async run(): Promise<void> {
    await this.theme.hydrate();
    await this.auth.hydrate();
    await Promise.all([
      this.platform.prepare(document.documentElement.classList.contains('ion-palette-dark')),
      this.network.start(),
      this.deepLink.start(),
      this.push.refresh(),
    ]);
  }
}
