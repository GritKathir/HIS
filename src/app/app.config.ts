import { provideHttpClient, withInterceptors } from '@angular/common/http';
import type { ApplicationConfig } from '@angular/core';
import { inject, provideAppInitializer } from '@angular/core';
import {
  PreloadAllModules,
  provideRouter,
  RouteReuseStrategy,
  withComponentInputBinding,
  withPreloading,
  withViewTransitions,
} from '@angular/router';
import { IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { routes } from './app.routes';
import { registerIcons } from './core/icons';
import { httpInterceptorFns } from './core/interceptors/http-interceptors';
import { AppStartup } from './core/services/app-startup.service';

export const appConfig: ApplicationConfig = {
  providers: [
    { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
    provideIonicAngular({ animated: false, rippleEffect: false }),
    provideRouter(
      routes,
      withPreloading(PreloadAllModules),
      withComponentInputBinding(),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition, from, to }) => {
          const root = document.documentElement;
          const backward =
            to.url.map((segment) => segment.path).join('/').length <
            from.url.map((segment) => segment.path).join('/').length;
          root.dataset['vt'] = backward ? 'back' : 'forward';
          void transition.finished.finally(() => {
            delete root.dataset['vt'];
          });
        },
      }),
    ),
    provideHttpClient(withInterceptors(httpInterceptorFns())),
    provideAppInitializer(() => {
      registerIcons();
      return inject(AppStartup).run();
    }),
  ],
};
