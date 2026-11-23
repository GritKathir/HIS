import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  ActionSheetController,
  AlertController,
  IonButton,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';

import { APP_ROUTES } from '../../../../core/constants/routes';
import { messageOf } from '../../../../core/models/api-error.model';
import { AuthService } from '../../../../core/services/auth.service';
import { CameraService } from '../../../../core/services/native/camera.service';
import { safeImageSrc } from '../../../../core/utils/image-src';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { InitialsPipe } from '../../../../shared/pipes/initials.pipe';
import { ProfileStore } from '../../services/profile.store';

@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonButton,
    ErrorStateComponent,
    InitialsPipe,
  ],
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly camera = inject(CameraService);
  private readonly actionSheet = inject(ActionSheetController);
  private readonly alerts = inject(AlertController);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly store = inject(ProfileStore);
  readonly photoError = signal<string | null>(null);
  readonly safeImageSrc = safeImageSrc;

  constructor() {
    this.store.load();
  }

  async choosePhoto(): Promise<void> {
    const sheet = await this.actionSheet.create({
      header: 'Staff photo',
      buttons: [
        { text: 'Take photo', data: 'camera' },
        { text: 'Choose from library', data: 'gallery' },
        { text: 'Cancel', role: 'cancel' },
      ],
    });
    await sheet.present();
    const result = await sheet.onDidDismiss<string>();
    if (result.data !== 'camera' && result.data !== 'gallery') {
      return;
    }

    this.photoError.set(null);
    try {
      const image = result.data === 'camera' ? await this.camera.capture() : await this.camera.pickFromGallery();
      if (!image || !safeImageSrc(image)) {
        if (image) {
          this.photoError.set('That photo could not be used.');
        }
        return;
      }
      this.store.updateAvatar(image);
    } catch (error) {
      this.photoError.set(messageOf(error));
    }
  }

  async confirmSignOut(): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Sign out',
      message: 'You will need your staff password to open the ward board again.',
      buttons: [
        { text: 'Stay signed in', role: 'cancel' },
        {
          text: 'Sign out',
          role: 'destructive',
          handler: () => {
            this.signOut();
          },
        },
      ],
    });
    await alert.present();
  }

  private signOut(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl(APP_ROUTES.login),
      error: () => void this.router.navigateByUrl(APP_ROUTES.login),
    });
  }
}
