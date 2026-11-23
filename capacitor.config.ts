import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'health.harvis.his',
  appName: 'Harvis HIS',
  webDir: 'www',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'banner', 'list'],
    },
    Keyboard: {
      resize: 'ionic',
    },
  },
};

export default config;
