import { BLE_CONFIG } from '../constants/ble';
import type { AerionConnectionState, BleDeviceInfo, SensorReading } from '../types/aerion';

type StateListener = (state: AerionConnectionState) => void;
type ReadingListener = (reading: SensorReading) => void;
type DevicesListener = (devices: BleDeviceInfo[]) => void;
type IntervalListener = (interval: number | null) => void;
type ErrorListener = (error: string | null) => void;

export class AerionBleService {
  private deviceMap = new Map<string, BluetoothDevice>();
  private deviceMetaMap = new Map<string, BleDeviceInfo>();

  private connectedDevice: BluetoothDevice | null = null;
  private tempChar: BluetoothRemoteGATTCharacteristic | null = null;
  private humidityChar: BluetoothRemoteGATTCharacteristic | null = null;
  private intervalChar: BluetoothRemoteGATTCharacteristic | null = null;

  private connectionState: AerionConnectionState = 'disconnected';
  private configuredInterval: number | null = null;
  private latestTemp: number | null = null;
  private latestHumidity: number | null = null;
  private manualDisconnect = false;
  private autoReconnect = true;

  private stateListeners = new Set<StateListener>();
  private readingListeners = new Set<ReadingListener>();
  private devicesListeners = new Set<DevicesListener>();
  private intervalListeners = new Set<IntervalListener>();
  private errorListeners = new Set<ErrorListener>();

  private boundOnTempNotify = (event: Event) => {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    if (target.value) this.handleTemperatureData(target.value);
  };

  private boundOnHumidityNotify = (event: Event) => {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    if (target.value) this.handleHumidityData(target.value);
  };

  private boundOnDisconnected = () => {
    const device = this.connectedDevice;
    this.cleanupCharacteristics();

    if (!this.manualDisconnect && this.autoReconnect && device && this.connectionState === 'connected') {
      this.setState('reconnecting');
      void this.attemptReconnect(device);
    } else {
      this.connectedDevice = null;
      this.setState('disconnected');
    }
  };

  get isWebBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.bluetooth !== 'undefined';
  }

  getState(): AerionConnectionState {
    return this.connectionState;
  }

  getConnectedDeviceInfo(): BleDeviceInfo | null {
    if (!this.connectedDevice) return null;
    return this.deviceMetaMap.get(this.connectedDevice.id) ?? null;
  }

  getDiscoveredDevices(): BleDeviceInfo[] {
    return Array.from(this.deviceMetaMap.values());
  }

  getConfiguredInterval(): number | null {
    return this.configuredInterval;
  }

  setAutoReconnect(enabled: boolean): void {
    this.autoReconnect = enabled;
  }

  onStateChange(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  onReading(listener: ReadingListener): () => void {
    this.readingListeners.add(listener);
    return () => this.readingListeners.delete(listener);
  }

  onDevicesChange(listener: DevicesListener): () => void {
    this.devicesListeners.add(listener);
    return () => this.devicesListeners.delete(listener);
  }

  onIntervalChange(listener: IntervalListener): () => void {
    this.intervalListeners.add(listener);
    return () => this.intervalListeners.delete(listener);
  }

  onError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }

  private setState(next: AerionConnectionState): void {
    this.connectionState = next;
    this.stateListeners.forEach((cb) => cb(next));
  }

  private emitError(msg: string | null): void {
    this.errorListeners.forEach((cb) => cb(msg));
  }

  private emitDevices(): void {
    const list = this.getDiscoveredDevices();
    this.devicesListeners.forEach((cb) => cb(list));
  }

  private setConfiguredInterval(val: number | null): void {
    this.configuredInterval = val;
    this.intervalListeners.forEach((cb) => cb(val));
  }

  /**
   * Load previously authorized Web Bluetooth devices (if browser supports getDevices())
   */
  async loadAuthorizedDevices(): Promise<void> {
    if (!this.isWebBluetoothSupported || !navigator.bluetooth?.getDevices) return;
    try {
      const devices = await navigator.bluetooth.getDevices();
      devices.forEach((device) => this.registerDevice(device, true));
      this.emitDevices();
    } catch {
      // Silently ignore if permissions API is restricted
    }
  }

  private registerDevice(device: BluetoothDevice, isPairedBrowserDevice: boolean): BleDeviceInfo {
    this.deviceMap.set(device.id, device);
    const name = device.name?.trim() || 'Unnamed BLE Device';
    const isAerion = name.toUpperCase().startsWith(BLE_CONFIG.DEFAULT_DEVICE_PREFIX);
    const info: BleDeviceInfo = {
      id: device.id,
      name,
      rssi: null, // Web Bluetooth GATT does not expose RSSI directly after pairing
      lastSeen: new Date().toISOString(),
      isAerion,
      isPairedBrowserDevice,
    };
    this.deviceMetaMap.set(device.id, info);
    return info;
  }

  /**
   * Trigger native Web Bluetooth device chooser and connect to the selected ESP32
   */
  async scanAndSelectDevice(filterAerionOnly: boolean): Promise<boolean> {
    this.emitError(null);

    if (!this.isWebBluetoothSupported || !navigator.bluetooth) {
      this.emitError(
        'Web Bluetooth API is unavailable in this browser or context. Use Chrome, Edge, or Opera over HTTPS/localhost, or launch Demo Mode.'
      );
      this.setState('failed');
      return false;
    }

    this.setState('scanning');

    try {
      const options: RequestDeviceOptions = filterAerionOnly
        ? {
            filters: [{ namePrefix: BLE_CONFIG.DEFAULT_DEVICE_PREFIX }],
            optionalServices: [BLE_CONFIG.SERVICE_UUID],
          }
        : {
            acceptAllDevices: true,
            optionalServices: [BLE_CONFIG.SERVICE_UUID],
          };

      const device = await navigator.bluetooth.requestDevice(options);
      this.registerDevice(device, true);
      this.emitDevices();
      return await this.connectToDevice(device.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (
        message.toLowerCase().includes('cancelled') ||
        message.toLowerCase().includes('canceled')
      ) {
        // User dismissed picker — return cleanly to disconnected
        this.setState(this.connectedDevice ? 'connected' : 'disconnected');
        return false;
      }
      this.emitError(`BLE discovery failed: ${message}`);
      this.setState('failed');
      return false;
    }
  }

  async connectToDevice(deviceId: string): Promise<boolean> {
    const device = this.deviceMap.get(deviceId);
    if (!device) {
      this.emitError('Selected BLE device handle is no longer available. Please scan again.');
      return false;
    }

    this.emitError(null);
    this.manualDisconnect = false;

    if (this.connectedDevice && this.connectedDevice.id !== device.id) {
      await this.disconnect();
    }

    this.connectedDevice = device;
    this.latestTemp = null;
    this.latestHumidity = null;
    this.setState('connecting');

    try {
      device.removeEventListener('gattserverdisconnected', this.boundOnDisconnected);
      device.addEventListener('gattserverdisconnected', this.boundOnDisconnected);

      if (!device.gatt) {
        throw new Error('GATT server interface is unavailable on this device.');
      }

      const server = await device.gatt.connect();
      const service = await server.getPrimaryService(BLE_CONFIG.SERVICE_UUID);

      // Discover characteristics matching ESP32 firmware UUIDs
      this.tempChar = await service.getCharacteristic(BLE_CONFIG.TEMPERATURE_CHAR_UUID);
      this.humidityChar = await service.getCharacteristic(BLE_CONFIG.HUMIDITY_CHAR_UUID);
      this.intervalChar = await service.getCharacteristic(BLE_CONFIG.SAMPLING_INTERVAL_CHAR_UUID);

      await this.subscribeCharacteristics();
      await this.readSamplingInterval();

      this.registerDevice(device, true);
      this.emitDevices();
      this.setState('connected');
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitError(
        `Connection to ${device.name || 'ESP32'} failed: ${message}. Verify the AERION service UUID (${BLE_CONFIG.SERVICE_UUID}) is advertising.`
      );
      this.cleanupCharacteristics();
      this.connectedDevice = null;
      this.setState('failed');
      return false;
    }
  }

  private async attemptReconnect(device: BluetoothDevice): Promise<void> {
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (this.manualDisconnect || this.connectionState !== 'reconnecting') return;
      await new Promise((r) => setTimeout(r, 3000));
      if (this.manualDisconnect || this.connectionState !== 'reconnecting') return;
      try {
        if (!device.gatt) continue;
        const server = await device.gatt.connect();
        const service = await server.getPrimaryService(BLE_CONFIG.SERVICE_UUID);
        this.tempChar = await service.getCharacteristic(BLE_CONFIG.TEMPERATURE_CHAR_UUID);
        this.humidityChar = await service.getCharacteristic(BLE_CONFIG.HUMIDITY_CHAR_UUID);
        this.intervalChar = await service.getCharacteristic(BLE_CONFIG.SAMPLING_INTERVAL_CHAR_UUID);
        await this.subscribeCharacteristics();
        await this.readSamplingInterval();
        this.setState('connected');
        return;
      } catch {
        // Retry next attempt
      }
    }
    this.connectedDevice = null;
    this.setState('disconnected');
  }

  private async subscribeCharacteristics(): Promise<void> {
    if (this.tempChar) {
      if (this.tempChar.properties.notify) {
        this.tempChar.removeEventListener('characteristicvaluechanged', this.boundOnTempNotify);
        this.tempChar.addEventListener('characteristicvaluechanged', this.boundOnTempNotify);
        await this.tempChar.startNotifications();
      }
      if (this.tempChar.properties.read) {
        try {
          const val = await this.tempChar.readValue();
          this.handleTemperatureData(val);
        } catch {
          // Ignore initial read error if notify handles it
        }
      }
    }

    if (this.humidityChar) {
      if (this.humidityChar.properties.notify) {
        this.humidityChar.removeEventListener(
          'characteristicvaluechanged',
          this.boundOnHumidityNotify
        );
        this.humidityChar.addEventListener(
          'characteristicvaluechanged',
          this.boundOnHumidityNotify
        );
        await this.humidityChar.startNotifications();
      }
      if (this.humidityChar.properties.read) {
        try {
          const val = await this.humidityChar.readValue();
          this.handleHumidityData(val);
        } catch {
          // Ignore initial read error
        }
      }
    }
  }

  private decodeUtf8(view: DataView): string {
    return new TextDecoder('utf-8').decode(view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength)).trim();
  }

  private handleTemperatureData(view: DataView): void {
    const str = this.decodeUtf8(view);
    const parsed = Number.parseFloat(str);
    if (!Number.isNaN(parsed) && parsed >= -50.0 && parsed <= 100.0) {
      this.latestTemp = Number(parsed.toFixed(2));
      this.emitReadingIfReady();
    }
  }

  private handleHumidityData(view: DataView): void {
    const str = this.decodeUtf8(view);
    const parsed = Number.parseFloat(str);
    if (!Number.isNaN(parsed) && parsed >= 0.0 && parsed <= 100.0) {
      this.latestHumidity = Number(parsed.toFixed(2));
      this.emitReadingIfReady();
    }
  }

  private emitReadingIfReady(): void {
    if (this.latestTemp === null || this.latestHumidity === null) return;
    const reading: SensorReading = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      temperature: this.latestTemp,
      humidity: this.latestHumidity,
      timestamp: new Date().toISOString(),
      isDemo: false,
      sourceLabel: 'BLE Hardware',
    };
    this.readingListeners.forEach((cb) => cb(reading));
  }

  async readSamplingInterval(): Promise<number | null> {
    if (!this.intervalChar) return null;
    try {
      const view = await this.intervalChar.readValue();
      const str = this.decodeUtf8(view);
      const parsed = Number.parseInt(str, 10);
      if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 300) {
        this.setConfiguredInterval(parsed);
        return parsed;
      }
    } catch {
      // Ignore read failures
    }
    return null;
  }

  async writeSamplingInterval(seconds: number): Promise<boolean> {
    if (!this.intervalChar || seconds < 1 || seconds > 300) return false;
    try {
      const payload = new TextEncoder().encode(String(seconds));
      if (typeof this.intervalChar.writeValueWithResponse === 'function') {
        await this.intervalChar.writeValueWithResponse(payload);
      } else {
        await this.intervalChar.writeValue(payload);
      }
      const readBack = await this.readSamplingInterval();
      return readBack === seconds;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.emitError(`Failed to update sampling interval: ${message}`);
      return false;
    }
  }

  async disconnect(): Promise<void> {
    this.manualDisconnect = true;
    this.cleanupCharacteristics();
    if (this.connectedDevice) {
      this.connectedDevice.removeEventListener('gattserverdisconnected', this.boundOnDisconnected);
      if (this.connectedDevice.gatt?.connected) {
        try {
          this.connectedDevice.gatt.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
      this.connectedDevice = null;
    }
    this.setConfiguredInterval(null);
    this.setState('disconnected');
  }

  private cleanupCharacteristics(): void {
    if (this.tempChar) {
      this.tempChar.removeEventListener('characteristicvaluechanged', this.boundOnTempNotify);
      try {
        void this.tempChar.stopNotifications();
      } catch {
        // Ignore
      }
    }
    if (this.humidityChar) {
      this.humidityChar.removeEventListener('characteristicvaluechanged', this.boundOnHumidityNotify);
      try {
        void this.humidityChar.stopNotifications();
      } catch {
        // Ignore
      }
    }
    this.tempChar = null;
    this.humidityChar = null;
    this.intervalChar = null;
  }
}

export const bleService = new AerionBleService();

