import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { BLE_CONFIG } from '../constants/ble';
import { bleService } from '../services/bleService';
import { storageService } from '../services/storage';
import type {
  AerionConnectionState,
  AlertNotification,
  AppSettings,
  BleDeviceInfo,
  NavModuleId,
  SensorReading,
} from '../types/aerion';

interface AerionContextValue {
  activeModule: NavModuleId;
  setActiveModule: (module: NavModuleId) => void;

  // BLE State
  isWebBluetoothSupported: boolean;
  connectionState: AerionConnectionState;
  connectedDevice: BleDeviceInfo | null;
  discoveredDevices: BleDeviceInfo[];
  bleError: string | null;
  clearBleError: () => void;
  configuredInterval: number;
  scanAndConnect: () => Promise<boolean>;
  connectDeviceById: (id: string) => Promise<boolean>;
  disconnectDevice: () => Promise<void>;
  updateSamplingInterval: (seconds: number) => Promise<boolean>;
  refreshSamplingInterval: () => Promise<number | null>;

  // Telemetry & Demo Mode
  isDemoMode: boolean;
  enableDemoMode: () => void;
  disableDemoMode: () => void;
  latestReading: SensorReading | null;
  history: SensorReading[];
  movingAverage: {
    temperature: number | null;
    humidity: number | null;
    sampleCount: number;
  };
  stats: {
    minTemp: number | null;
    maxTemp: number | null;
    avgTemp: number | null;
    minHum: number | null;
    maxHum: number | null;
    avgHum: number | null;
  };
  isLiveFeedPaused: boolean;
  setLiveFeedPaused: (paused: boolean) => void;
  clearHistory: () => void;

  // Settings
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  formatTemp: (tempC: number) => number;
  tempUnit: '°C' | '°F';

  // Notifications / Toasts
  toasts: AlertNotification[];
  alertHistory: AlertNotification[];
  pushToast: (
    title: string,
    body: string,
    severity?: AlertNotification['severity'],
    isDemo?: boolean
  ) => void;
  dismissToast: (id: string) => void;
  clearAlertHistory: () => void;
}

const AerionContext = createContext<AerionContextValue | null>(null);

const ALERT_COOLDOWN_MS = 3 * 60 * 1000;

export function AerionProvider({ children }: { children: React.ReactNode }) {
  const [activeModule, setActiveModule] = useState<NavModuleId>('dashboard');
  const [settings, setSettings] = useState<AppSettings>(() => storageService.getSettings());

  const [connectionState, setConnectionState] = useState<AerionConnectionState>(
    bleService.getState()
  );
  const [discoveredDevices, setDiscoveredDevices] = useState<BleDeviceInfo[]>(() =>
    bleService.getDiscoveredDevices()
  );
  const [connectedDevice, setConnectedDevice] = useState<BleDeviceInfo | null>(() =>
    bleService.getConnectedDeviceInfo()
  );
  const [bleError, setBleError] = useState<string | null>(null);
  const [hardwareInterval, setHardwareInterval] = useState<number | null>(null);
  const [demoInterval, setDemoInterval] = useState<number>(settings.defaultInterval);

  const [isDemoMode, setIsDemoMode] = useState(false);
  const [history, setHistory] = useState<SensorReading[]>(() =>
    storageService.getSavedReadings()
  );
  const [isLiveFeedPaused, setLiveFeedPaused] = useState(false);

  const [toasts, setToasts] = useState<AlertNotification[]>([]);
  const [alertHistory, setAlertHistory] = useState<AlertNotification[]>([]);

  const lastAlertTimestampRef = useRef<number>(0);
  const demoTimerRef = useRef<number | null>(null);
  const isDemoModeRef = useRef(isDemoMode);
  const settingsRef = useRef(settings);
  const latestReadingRef = useRef<SensorReading | null>(
    history.length > 0 ? history[history.length - 1] : null
  );

  useEffect(() => {
    isDemoModeRef.current = isDemoMode;
  }, [isDemoMode]);

  useEffect(() => {
    settingsRef.current = settings;
    bleService.setAutoReconnect(settings.autoReconnect);
  }, [settings]);

  const latestReading = history.length > 0 ? history[history.length - 1] : null;
  useEffect(() => {
    latestReadingRef.current = latestReading;
  }, [latestReading]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (
      title: string,
      body: string,
      severity: AlertNotification['severity'] = 'info',
      isDemo = false
    ) => {
      const item: AlertNotification = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title,
        body,
        severity,
        timestamp: new Date().toISOString(),
        isDemo,
      };
      setToasts((prev) => [item, ...prev].slice(0, 4));
      setAlertHistory((prev) => [item, ...prev].slice(0, 30));

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 4500);
    },
    []
  );

  const checkThresholdAlerts = useCallback(
    (reading: SensorReading) => {
      const cfg = settingsRef.current;
      if (!cfg.alertsEnabled) return;

      const now = Date.now();
      if (now - lastAlertTimestampRef.current < ALERT_COOLDOWN_MS) return;

      const unitLabel = cfg.isFahrenheit ? '°F' : '°C';
      const displayTemp = cfg.isFahrenheit
        ? (reading.temperature * 9) / 5 + 32
        : reading.temperature;

      if (reading.temperature >= cfg.highTempThreshold) {
        const threshDisplay = cfg.isFahrenheit
          ? (cfg.highTempThreshold * 9) / 5 + 32
          : cfg.highTempThreshold;
        lastAlertTimestampRef.current = now;
        pushToast(
          'High Temperature Warning',
          `Recorded ${displayTemp.toFixed(1)}${unitLabel}, exceeding threshold (${threshDisplay.toFixed(1)}${unitLabel}).`,
          'warning',
          reading.isDemo
        );
      } else if (reading.temperature <= cfg.lowTempThreshold) {
        const threshDisplay = cfg.isFahrenheit
          ? (cfg.lowTempThreshold * 9) / 5 + 32
          : cfg.lowTempThreshold;
        lastAlertTimestampRef.current = now;
        pushToast(
          'Low Temperature Warning',
          `Recorded ${displayTemp.toFixed(1)}${unitLabel}, below threshold (${threshDisplay.toFixed(1)}${unitLabel}).`,
          'warning',
          reading.isDemo
        );
      } else if (reading.humidity >= cfg.highHumidityThreshold) {
        lastAlertTimestampRef.current = now;
        pushToast(
          'High Humidity Warning',
          `Humidity reached ${reading.humidity.toFixed(1)}%, exceeding limit (${cfg.highHumidityThreshold.toFixed(1)}%).`,
          'warning',
          reading.isDemo
        );
      }
    },
    [pushToast]
  );

  const appendReading = useCallback(
    (reading: SensorReading) => {
      if (!reading.isDemo) {
        storageService.saveReading(reading);
      }
      checkThresholdAlerts(reading);
      setHistory((prev) => {
        const next = [...prev, reading];
        if (next.length > 1000) {
          return next.slice(next.length - 1000);
        }
        return next;
      });
    },
    [checkThresholdAlerts]
  );

  // Initialize BLE listeners and load any previously authorized Web Bluetooth devices
  useEffect(() => {
    void bleService.loadAuthorizedDevices();

    const unsubState = bleService.onStateChange((state) => {
      setConnectionState(state);
      setConnectedDevice(bleService.getConnectedDeviceInfo());
      if (state === 'connected') {
        const info = bleService.getConnectedDeviceInfo();
        if (info) {
          storageService.setLastConnectedDeviceId(info.id);
          pushToast(
            'ESP32 Connected',
            `Live BLE GATT telemetry active on ${info.name}.`,
            'success',
            false
          );
        }
      }
    });

    const unsubDevices = bleService.onDevicesChange((devices) => {
      setDiscoveredDevices(devices);
    });

    const unsubInterval = bleService.onIntervalChange((interval) => {
      setHardwareInterval(interval);
    });

    const unsubError = bleService.onError((err) => {
      setBleError(err);
    });

    const unsubReading = bleService.onReading((reading) => {
      if (!isDemoModeRef.current) {
        appendReading(reading);
      }
    });

    return () => {
      unsubState();
      unsubDevices();
      unsubInterval();
      unsubError();
      unsubReading();
    };
  }, [appendReading, pushToast]);

  // Demo Mode simulation loop
  useEffect(() => {
    if (!isDemoMode) {
      if (demoTimerRef.current !== null) {
        window.clearInterval(demoTimerRef.current);
        demoTimerRef.current = null;
      }
      return;
    }

    const intervalMs = Math.max(1000, demoInterval * 1000);
    demoTimerRef.current = window.setInterval(() => {
      const currentT = latestReadingRef.current?.temperature ?? 24.2;
      const currentH = latestReadingRef.current?.humidity ?? 54.0;
      const deltaT = (Math.random() - 0.5) * 0.45;
      const deltaH = (Math.random() - 0.5) * 0.9;

      const nextTemp = Number(Math.min(38.0, Math.max(16.0, currentT + deltaT)).toFixed(1));
      const nextHum = Number(Math.min(85.0, Math.max(25.0, currentH + deltaH)).toFixed(1));

      appendReading({
        id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        temperature: nextTemp,
        humidity: nextHum,
        timestamp: new Date().toISOString(),
        isDemo: true,
        sourceLabel: 'Demo Simulator',
      });
    }, intervalMs);

    return () => {
      if (demoTimerRef.current !== null) {
        window.clearInterval(demoTimerRef.current);
        demoTimerRef.current = null;
      }
    };
  }, [isDemoMode, demoInterval, appendReading]);

  const enableDemoMode = useCallback(() => {
    if (isDemoModeRef.current) return;
    if (bleService.getState() === 'connected' || bleService.getState() === 'connecting') {
      void bleService.disconnect();
    }

    const now = Date.now();
    const seeded: SensorReading[] = Array.from({ length: 30 }, (_, i) => {
      const timestamp = new Date(now - (30 - i) * 2 * 60 * 1000).toISOString();
      const temp = 22.8 + Math.sin(i / 3) * 2.4 + Math.random() * 0.4;
      const hum = 53.0 + Math.cos(i / 4) * 5.5 + Math.random() * 0.8;
      return {
        id: `demo-seed-${i}-${now}`,
        temperature: Number(temp.toFixed(1)),
        humidity: Number(hum.toFixed(1)),
        timestamp,
        isDemo: true,
        sourceLabel: 'Demo Simulator',
      };
    });

    setIsDemoMode(true);
    setLiveFeedPaused(false);
    setHistory(seeded);
    pushToast(
      'Demo Simulation Active',
      'Streaming virtual ESP32 readings. Simulated data is excluded from saved hardware history.',
      'info',
      true
    );
  }, [pushToast]);

  const disableDemoMode = useCallback(() => {
    if (!isDemoModeRef.current) return;
    setIsDemoMode(false);
    setLiveFeedPaused(false);
    setHistory(storageService.getSavedReadings());
    pushToast(
      'Exited Demo Mode',
      'Restored genuine hardware telemetry workspace.',
      'info',
      false
    );
  }, [pushToast]);

  const scanAndConnect = useCallback(async () => {
    if (isDemoModeRef.current) {
      setIsDemoMode(false);
      setHistory(storageService.getSavedReadings());
    }
    return bleService.scanAndSelectDevice(settingsRef.current.filterAerionOnly);
  }, []);

  const connectDeviceById = useCallback(async (id: string) => {
    if (isDemoModeRef.current) {
      setIsDemoMode(false);
      setHistory(storageService.getSavedReadings());
    }
    return bleService.connectToDevice(id);
  }, []);

  const disconnectDevice = useCallback(async () => {
    await bleService.disconnect();
    pushToast('Disconnected', 'BLE link to ESP32 closed.', 'info', false);
  }, [pushToast]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      storageService.saveSettings(next);
      return next;
    });
  }, []);

  const updateSamplingInterval = useCallback(
    async (seconds: number): Promise<boolean> => {
      if (seconds < 1 || seconds > 300) return false;

      if (isDemoModeRef.current) {
        setDemoInterval(seconds);
        updateSettings({ defaultInterval: seconds });
        pushToast(
          'Simulated Interval Updated',
          `Demo ESP32 simulator sampling interval adjusted to ${seconds}s.`,
          'info',
          true
        );
        return true;
      }

      if (bleService.getState() !== 'connected') {
        pushToast(
          'No ESP32 Connected',
          'Connect a BLE device or launch Demo Mode to configure sampling interval.',
          'danger',
          false
        );
        return false;
      }

      const ok = await bleService.writeSamplingInterval(seconds);
      if (ok) {
        updateSettings({ defaultInterval: seconds });
        pushToast(
          'Sampling Interval Updated',
          `ESP32 confirmed new telemetry interval: ${seconds} seconds.`,
          'success',
          false
        );
      } else {
        pushToast(
          'Interval Write Failed',
          'ESP32 rejected or failed to acknowledge the sampling interval update.',
          'danger',
          false
        );
      }
      return ok;
    },
    [pushToast, updateSettings]
  );

  const refreshSamplingInterval = useCallback(async () => {
    if (isDemoModeRef.current) {
      pushToast(
        'Demo Interval Read',
        `Virtual ESP32 simulator is running at ${demoInterval}s interval.`,
        'info',
        true
      );
      return demoInterval;
    }
    const val = await bleService.readSamplingInterval();
    if (val !== null) {
      pushToast('Interval Refreshed', `ESP32 reported ${val}s sampling interval.`, 'info', false);
    }
    return val;
  }, [demoInterval, pushToast]);

  const clearHistory = useCallback(() => {
    storageService.clearReadings();
    if (isDemoModeRef.current) {
      setHistory((prev) => (prev.length > 0 ? [prev[prev.length - 1]] : []));
    } else {
      setHistory([]);
    }
    pushToast('History Cleared', 'All locally stored hardware telemetry records deleted.', 'info');
  }, [pushToast]);

  const clearAlertHistory = useCallback(() => {
    setAlertHistory([]);
  }, []);

  const clearBleError = useCallback(() => {
    setBleError(null);
  }, []);

  const movingAverage = useMemo(() => {
    if (history.length === 0) {
      return { temperature: null, humidity: null, sampleCount: 0 };
    }
    const windowSlice = history.slice(-BLE_CONFIG.MOVING_AVERAGE_WINDOW);
    const tempSum = windowSlice.reduce((acc, r) => acc + r.temperature, 0);
    const humSum = windowSlice.reduce((acc, r) => acc + r.humidity, 0);
    return {
      temperature: Number((tempSum / windowSlice.length).toFixed(2)),
      humidity: Number((humSum / windowSlice.length).toFixed(2)),
      sampleCount: windowSlice.length,
    };
  }, [history]);

  const stats = useMemo(() => {
    if (history.length === 0) {
      return {
        minTemp: null,
        maxTemp: null,
        avgTemp: null,
        minHum: null,
        maxHum: null,
        avgHum: null,
      };
    }
    let minT = history[0].temperature;
    let maxT = history[0].temperature;
    let sumT = 0;
    let minH = history[0].humidity;
    let maxH = history[0].humidity;
    let sumH = 0;

    for (const r of history) {
      if (r.temperature < minT) minT = r.temperature;
      if (r.temperature > maxT) maxT = r.temperature;
      sumT += r.temperature;
      if (r.humidity < minH) minH = r.humidity;
      if (r.humidity > maxH) maxH = r.humidity;
      sumH += r.humidity;
    }

    return {
      minTemp: minT,
      maxTemp: maxT,
      avgTemp: sumT / history.length,
      minHum: minH,
      maxHum: maxH,
      avgHum: sumH / history.length,
    };
  }, [history]);

  const formatTemp = useCallback(
    (tempC: number) => (settings.isFahrenheit ? (tempC * 9) / 5 + 32 : tempC),
    [settings.isFahrenheit]
  );

  const tempUnit = settings.isFahrenheit ? '°F' : '°C';
  const configuredInterval = isDemoMode
    ? demoInterval
    : hardwareInterval ?? settings.defaultInterval;

  const value: AerionContextValue = {
    activeModule,
    setActiveModule,
    isWebBluetoothSupported: bleService.isWebBluetoothSupported,
    connectionState,
    connectedDevice,
    discoveredDevices,
    bleError,
    clearBleError,
    configuredInterval,
    scanAndConnect,
    connectDeviceById,
    disconnectDevice,
    updateSamplingInterval,
    refreshSamplingInterval,
    isDemoMode,
    enableDemoMode,
    disableDemoMode,
    latestReading,
    history,
    movingAverage,
    stats,
    isLiveFeedPaused,
    setLiveFeedPaused,
    clearHistory,
    settings,
    updateSettings,
    formatTemp,
    tempUnit,
    toasts,
    alertHistory,
    pushToast,
    dismissToast,
    clearAlertHistory,
  };

  return <AerionContext.Provider value={value}>{children}</AerionContext.Provider>;
}

export function useAerion(): AerionContextValue {
  const ctx = useContext(AerionContext);
  if (!ctx) throw new Error('useAerion must be used within AerionProvider');
  return ctx;
}

