import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { App, type URLOpenListenerEvent } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

import { safeReturnUrl } from '../../utils/return-url';

@Injectable({ providedIn: 'root' })
export class DeepLinkService {
  private readonly router = inject(Router);

  async start(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    await App.addListener('appUrlOpen', (event) => {
      const path = this.toAppPath(event);
      if (path) {
        void this.router.navigateByUrl(path);
      }
    });
  }

  toAppPath(event: Pick<URLOpenListenerEvent, 'url'>): string | null {
    try {
      const url = new URL(event.url);
      const raw =
        url.protocol === 'harvis:'
          ? `${url.host ? `/${url.host}` : ''}${url.pathname}${url.search}`
          : url.protocol === 'https:' || url.protocol === 'http:'
            ? `${url.pathname}${url.search}`
            : '';
      const path = raw.startsWith('/') ? raw : `/${raw}`;
      if (!path.startsWith('/tabs')) {
        return null;
      }
      return safeReturnUrl(path, '') || null;
    } catch {
      return null;
    }
  }
}
