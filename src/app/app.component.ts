import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { IonApp, IonProgressBar, IonRouterOutlet } from '@ionic/angular';

import { LoadingService } from './core/services/loading.service';
import { OfflineBannerComponent } from './shared/components/offline-banner/offline-banner.component';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IonApp, IonRouterOutlet, IonProgressBar, OfflineBannerComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  readonly loading = inject(LoadingService);
}
