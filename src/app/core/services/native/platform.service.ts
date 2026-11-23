import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { Keyboard, KeyboardResize } from '@capacitor/keyboard';
import { StatusBar, Style } from '@capacitor/status-bar';

@Injectable({ providedIn: 'root' })
export class PlatformService {
  readonly name = Capacitor.getPlatform();

  async prepare(dark: boolean): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      await StatusBar.setOverlaysWebView({ overlay: false });
      await StatusBar.setStyle({ style: dark ? Style.Light : Style.Dark });
    } catch {
      // Status bar styling is native-only.
    }

    try {
      await Keyboard.setResizeMode({ mode: KeyboardResize.Ionic });
    } catch {
      // Keyboard resizing is native-only.
    }
  }
}
