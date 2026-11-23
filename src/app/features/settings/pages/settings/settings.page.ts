import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToggle,
  IonToolbar,
} from '@ionic/angular';

import { environment } from '../../../../../environments/environment';
import { BluetoothService } from '../../../../core/services/native/bluetooth.service';
import { PlatformService } from '../../../../core/services/native/platform.service';
import { PushNotificationService } from '../../../../core/services/native/push-notification.service';
import { NetworkService } from '../../../../core/services/network.service';
import { ThemeService, type ThemeMode } from '../../../../core/services/theme.service';
import { MotionEngine } from '../../../../motion/motion.engine';
import { PressDirective } from '../../../../motion/press.directive';

@Component({
  selector: 'app-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonSegment,
    IonSegmentButton,
    IonToggle,
    PressDirective,
  ],
  templateUrl: './settings.page.html',
})
export class SettingsPage {
  private readonly motion = inject(MotionEngine);
  readonly theme = inject(ThemeService);
  readonly push = inject(PushNotificationService);
  readonly network = inject(NetworkService);
  readonly platform = inject(PlatformService);
  readonly bluetooth = inject(BluetoothService).availability();
  readonly appVersion = environment.appVersion;
  readonly appName = environment.appName;

  onTheme(event: CustomEvent): void {
    const value = event.detail.value as ThemeMode | undefined;
    if (value === 'system' || value === 'light' || value === 'dark') {
      this.motion.viewTransition(() => {
        void this.theme.setMode(value);
      });
    }
  }

  onPush(event: CustomEvent): void {
    const checked = Boolean(event.detail.checked);
    if (checked === this.push.enabled()) {
      return;
    }
    void this.push.setEnabled(checked);
  }
}
