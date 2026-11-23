import { Injectable } from '@angular/core';
import { Camera, type MediaResult, MediaTypeSelection } from '@capacitor/camera';

import { ApiException } from '../../models/api-error.model';

@Injectable({ providedIn: 'root' })
export class CameraService {
  async capture(): Promise<string | null> {
    return this.run(async () => {
      const permission = await Camera.requestPermissions({ permissions: ['camera'] });
      if (permission.camera === 'denied') {
        throw new ApiException('permission', 'Camera permission was denied.');
      }

      return Camera.takePhoto({
        quality: 60,
        targetWidth: 512,
        targetHeight: 512,
        correctOrientation: true,
        saveToGallery: false,
        editable: 'no',
        webUseInput: true,
      });
    });
  }

  async pickFromGallery(): Promise<string | null> {
    return this.run(async () => {
      const permission = await Camera.requestPermissions({ permissions: ['photos'] });
      if (permission.photos === 'denied') {
        throw new ApiException('permission', 'Photo library permission was denied.');
      }

      const picked = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: false,
        quality: 60,
        targetWidth: 512,
        targetHeight: 512,
        correctOrientation: true,
        editable: 'no',
        webUseInput: true,
      });
      const photo = picked.results[0];
      if (!photo) {
        return null;
      }
      return photo;
    });
  }

  private async run(action: () => Promise<MediaResult | null>): Promise<string | null> {
    try {
      const photo = await action();
      if (!photo) {
        return null;
      }
      return toImageSrc(photo);
    } catch (error) {
      if (wasCancelled(error)) {
        return null;
      }
      if (error instanceof ApiException) {
        throw error;
      }
      throw new ApiException('camera', 'The photo could not be read from this device.');
    }
  }
}

function toImageSrc(photo: MediaResult): string {
  if (photo.thumbnail) {
    return photo.thumbnail.startsWith('data:') ? photo.thumbnail : `data:image/jpeg;base64,${photo.thumbnail}`;
  }
  if (photo.webPath) {
    return photo.webPath;
  }
  throw new ApiException('camera', 'The photo could not be read from this device.');
}

function wasCancelled(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  return message.includes('cancel') || message.includes('no image');
}
