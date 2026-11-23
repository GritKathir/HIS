import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonHeader, IonItem, IonLabel, IonList, IonTitle, IonToolbar } from '@ionic/angular';

import { APP_ROUTES } from '../../../../core/constants/routes';
import { messageOf } from '../../../../core/models/api-error.model';
import { AuthService } from '../../../../core/services/auth.service';
import { CameraService } from '../../../../core/services/native/camera.service';
import { safeImageSrc } from '../../../../core/utils/image-src';
import { MotionModalComponent } from '../../../../motion/motion-modal.component';
import { PressDirective } from '../../../../motion/press.directive';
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
    MotionModalComponent,
    PressDirective,
  ],
  templateUrl: './profile.page.html',
})
export class ProfilePage {
  private readonly camera = inject(CameraService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly store = inject(ProfileStore);
  readonly photoError = signal<string | null>(null);
  readonly sheet = signal<'photo' | 'sign-out' | null>(null);
  readonly safeImageSrc = safeImageSrc;

  constructor() {
    this.store.load();
  }

  openPhoto(): void {
    this.sheet.set('photo');
  }

  confirmSignOut(): void {
    this.sheet.set('sign-out');
  }

  async usePhoto(source: 'camera' | 'gallery'): Promise<void> {
    this.sheet.set(null);
    this.photoError.set(null);
    try {
      const image = source === 'camera' ? await this.camera.capture() : await this.camera.pickFromGallery();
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

  signOut(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl(APP_ROUTES.login),
      error: () => void this.router.navigateByUrl(APP_ROUTES.login),
    });
  }
}
