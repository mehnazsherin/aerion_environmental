/**
 * AERION BLE GATT UUID and Protocol Configuration
 * Matches esp32_firmware/aerion_esp32_ble.ino and lib/core/constants/ble_constants.dart
 */
export const BLE_CONFIG = {
  /** Aerion Custom 128-bit Service UUID */
  SERVICE_UUID: '4d61716d-0001-4b10-8000-00805f9b34fb',

  /** Temperature Characteristic UUID (Read, Notify) - UTF-8 decimal string in °C */
  TEMPERATURE_CHAR_UUID: '4d61716d-0002-4b10-8000-00805f9b34fb',

  /** Humidity Characteristic UUID (Read, Notify) - UTF-8 decimal string in % */
  HUMIDITY_CHAR_UUID: '4d61716d-0003-4b10-8000-00805f9b34fb',

  /** Sampling Interval Characteristic UUID (Read, Write) - UTF-8 integer string in seconds (1..300) */
  SAMPLING_INTERVAL_CHAR_UUID: '4d61716d-0004-4b10-8000-00805f9b34fb',

  /** Default device name prefix for filtering Aerion ESP32 devices */
  DEFAULT_DEVICE_PREFIX: 'AQM-',

  /** Default target device name */
  DEFAULT_TARGET_DEVICE_NAME: 'AQM-Meha',

  /** Default sampling interval in seconds */
  DEFAULT_SAMPLING_INTERVAL: 5,

  /** Moving average window size matching ESP32 firmware */
  MOVING_AVERAGE_WINDOW: 5,
} as const;

