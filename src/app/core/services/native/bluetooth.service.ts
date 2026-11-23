import { Injectable } from '@angular/core';

export interface BluetoothAvailability {
  enabled: boolean;
  reason: string;
}

/**
 * Bluetooth is intentionally not installed. Add a Capacitor Bluetooth plugin
 * in this service when a device workflow needs it, and call it from features
 * rather than from page components.
 */
@Injectable({ providedIn: 'root' })
export class BluetoothService {
  availability(): BluetoothAvailability {
    return {
      enabled: false,
      reason: 'Not configured. Add a Capacitor Bluetooth plugin when a device workflow needs it.',
    };
  }
}
