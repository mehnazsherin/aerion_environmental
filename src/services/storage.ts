import { BLE_CONFIG } from '../constants/ble';
import type { AppSettings, SensorReading } from '../types/aerion';

const KEYS = {
  READINGS: 'aerion_readings_history',
  SETTINGS: 'aerion_app_settings',
  LAST_DEVICE_ID: 'aerion_last_connected_device_id',
} as const;

const DEFAULT_SETTINGS: AppSettings = {
  isFahrenheit: false,
  defaultInterval: BLE_CONFIG.DEFAULT_SAMPLING_INTERVAL,
  targetDeviceName: BLE_CONFIG.DEFAULT_TARGET_DEVICE_NAME,
  autoReconnect: true,
  alertsEnabled: true,
  highTempThreshold: 35.0,
  lowTempThreshold: 15.0,
  highHumidityThreshold: 75.0,
  filterAerionOnly: true,
};

const MAX_STORED_READINGS = 2000;

export const storageService = {
  getSavedReadings(): SensorReading[] {
    try {
      const raw = localStorage.getItem(KEYS.READINGS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      // Filter strictly for genuine non-demo readings
      return parsed.filter(
        (item): item is SensorReading =>
          item &&
          typeof item.temperature === 'number' &&
          typeof item.humidity === 'number' &&
          typeof item.timestamp === 'string' &&
          item.isDemo === false
      );
    } catch {
      return [];
    }
  },

  saveReading(reading: SensorReading): void {
    // Strict policy: Never mix demo readings into persistent store
    if (reading.isDemo) return;
    try {
      const existing = this.getSavedReadings();
      existing.push(reading);
      if (existing.length > MAX_STORED_READINGS) {
        existing.splice(0, existing.length - MAX_STORED_READINGS);
      }
      localStorage.setItem(KEYS.READINGS, JSON.stringify(existing));
    } catch {
      // Ignore quota errors gracefully
    }
  },

  clearReadings(): void {
    try {
      localStorage.removeItem(KEYS.READINGS);
    } catch {
      // Ignore storage errors
    }
  },

  getSettings(): AppSettings {
    try {
      const raw = localStorage.getItem(KEYS.SETTINGS);
      if (!raw) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },

  saveSettings(settings: AppSettings): void {
    try {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  },

  getLastConnectedDeviceId(): string | null {
    try {
      return localStorage.getItem(KEYS.LAST_DEVICE_ID);
    } catch {
      return null;
    }
  },

  setLastConnectedDeviceId(id: string | null): void {
    try {
      if (id === null) {
        localStorage.removeItem(KEYS.LAST_DEVICE_ID);
      } else {
        localStorage.setItem(KEYS.LAST_DEVICE_ID, id);
      }
    } catch {
      // Ignore storage errors
    }
  },
};

