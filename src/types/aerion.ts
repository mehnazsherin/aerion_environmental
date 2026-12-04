export type NavModuleId =
  | 'dashboard'
  | 'devices'
  | 'monitoring'
  | 'analytics'
  | 'controls'
  | 'settings';

export type AerionConnectionState =
  | 'disconnected'
  | 'scanning'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'failed';

export interface SensorReading {
  id: string;
  temperature: number; // Always stored in °C
  humidity: number; // Relative humidity in %
  timestamp: string; // ISO string for clean serialization & React state
  isDemo: boolean;
  sourceLabel: 'BLE Hardware' | 'Demo Simulator';
}

export interface BleDeviceInfo {
  id: string;
  name: string;
  rssi: number | null;
  lastSeen: string;
  isAerion: boolean;
  isPairedBrowserDevice: boolean;
}

export interface AppSettings {
  isFahrenheit: boolean;
  defaultInterval: number;
  targetDeviceName: string;
  autoReconnect: boolean;
  alertsEnabled: boolean;
  highTempThreshold: number; // °C
  lowTempThreshold: number; // °C
  highHumidityThreshold: number; // %
  filterAerionOnly: boolean;
}

export interface AlertNotification {
  id: string;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  timestamp: string;
  isDemo: boolean;
}

