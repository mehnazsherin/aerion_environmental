import {
  AlertCircle,
  Bluetooth,
  BluetoothConnected,
  BluetoothSearching,
  Cpu,
  FlaskConical,
  Info,
  RefreshCw,
  X,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Switch } from '../components/ui/Switch';
import { BLE_CONFIG } from '../constants/ble';
import { useAerion } from '../context/AerionContext';

export function DevicesPage() {
  const {
    isWebBluetoothSupported,
    connectionState,
    connectedDevice,
    discoveredDevices,
    bleError,
    clearBleError,
    scanAndConnect,
    connectDeviceById,
    disconnectDevice,
    settings,
    updateSettings,
    isDemoMode,
    enableDemoMode,
    disableDemoMode,
    setActiveModule,
  } = useAerion();

  const isScanning = connectionState === 'scanning';
  const isConnecting = connectionState === 'connecting' || connectionState === 'reconnecting';
  const isConnected = connectionState === 'connected';

  const visibleDevices = settings.filterAerionOnly
    ? discoveredDevices.filter((d) => d.isAerion)
    : discoveredDevices;

  return (
    <div className="space-y-6">
      {/* Web Bluetooth Browser Notice */}
      {!isWebBluetoothSupported && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h2 className="text-sm font-bold">Web Bluetooth Unavailable in This Browser</h2>
              <p className="mt-0.5 text-xs text-amber-800">
                Web Bluetooth requires a Chromium-based browser (Chrome, Edge, or Opera) over HTTPS or localhost. You can evaluate every feature right now using Demo Mode.
              </p>
            </div>
          </div>
          {!isDemoMode && (
            <button
              type="button"
              onClick={enableDemoMode}
              className="shrink-0 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
            >
              Launch Demo Mode
            </button>
          )}
        </div>
      )}

      {/* Status & Filter Controls */}
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                isConnected
                  ? 'bg-emerald-50 text-emerald-600'
                  : isScanning
                    ? 'bg-sky-50 text-sky-600'
                    : 'bg-slate-100 text-slate-500'
              }`}
            >
              {isScanning ? (
                <RefreshCw className="h-5 w-5 animate-spin" />
              ) : isConnected ? (
                <BluetoothConnected className="h-5 w-5" />
              ) : (
                <Bluetooth className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {isScanning
                  ? 'Scanning via Web Bluetooth...'
                  : isConnecting
                    ? 'Connecting to ESP32 GATT Server...'
                    : isConnected
                      ? `Connected to ${connectedDevice?.name || 'ESP32'}`
                      : 'Ready to Discover ESP32 Monitors'}
              </div>
              <div className="text-xs text-slate-500">
                {settings.filterAerionOnly
                  ? `Filtering devices with "${BLE_CONFIG.DEFAULT_DEVICE_PREFIX}" name prefix`
                  : 'Showing all nearby Bluetooth Low Energy devices'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-44">
              <Switch
                checked={settings.filterAerionOnly}
                onChange={(val) => updateSettings({ filterAerionOnly: val })}
                label="AQM- devices only"
              />
            </div>

            <button
              type="button"
              disabled={isScanning || isConnecting}
              onClick={() => void scanAndConnect()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition hover:from-cyan-600 hover:to-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <BluetoothSearching className="h-4 w-4" />
              {isScanning ? 'Scanning...' : 'Scan & Pair ESP32'}
            </button>
          </div>
        </div>
      </Card>

      {/* Error Message */}
      {bleError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <p className="text-xs leading-relaxed font-medium">{bleError}</p>
          </div>
          <button
            type="button"
            onClick={clearBleError}
            aria-label="Dismiss error"
            className="rounded-lg p-1 text-red-500 hover:bg-red-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Discovered & Paired Hardware Devices */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
            Discovered BLE Sensors ({visibleDevices.length})
          </h2>
          {isConnected && (
            <button
              type="button"
              onClick={() => setActiveModule('dashboard')}
              className="text-xs font-semibold text-sky-600 hover:text-sky-700"
            >
              View Dashboard →
            </button>
          )}
        </div>

        {visibleDevices.length === 0 ? (
          <Card padding="lg" className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <BluetoothSearching className="h-7 w-7" />
            </div>
            <h3 className="mt-3 text-base font-bold text-slate-900">
              No Paired ESP32 Devices Yet
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              Ensure your ESP32 board is powered on and advertising with the{' '}
              <code className="font-mono font-semibold text-slate-700">
                {BLE_CONFIG.DEFAULT_DEVICE_PREFIX}
              </code>{' '}
              prefix (e.g.{' '}
              <code className="font-mono font-semibold text-slate-700">
                {settings.targetDeviceName}
              </code>
              ), then click <strong>Scan &amp; Pair ESP32</strong>.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => void scanAndConnect()}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2 text-xs font-bold text-white shadow-sm"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Scan for Device
              </button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {visibleDevices.map((device) => {
              const isCurrent = isConnected && connectedDevice?.id === device.id;
              return (
                <Card key={device.id} className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        isCurrent
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'bg-cyan-50 text-cyan-600'
                      }`}
                    >
                      <Cpu className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-bold text-slate-900">
                          {device.name}
                        </span>
                        {device.isAerion && (
                          <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-[10px] font-bold text-sky-700">
                            AERION
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
                        ID: {device.id}
                      </p>
                    </div>
                  </div>

                  {isCurrent ? (
                    <button
                      type="button"
                      onClick={() => void disconnectDevice()}
                      className="shrink-0 rounded-xl bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-700"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isConnecting}
                      onClick={() => void connectDeviceById(device.id)}
                      className="shrink-0 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-sky-700 disabled:opacity-60"
                    >
                      {isConnecting ? 'Connecting...' : 'Connect'}
                    </button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Virtual Simulator Card */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
          Virtual Hardware Simulator
        </h2>
        <Card className="flex flex-col justify-between gap-4 border-amber-200/80 bg-amber-50/30 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900">
                  Virtual ESP32 Simulator (AQM-Demo)
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase">
                  Simulated
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                Generates realistic temperature &amp; humidity telemetry when physical ESP32 hardware is unavailable. Kept strictly separate from genuine sensor storage.
              </p>
            </div>
          </div>

          {isDemoMode ? (
            <button
              type="button"
              onClick={disableDemoMode}
              className="shrink-0 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-50"
            >
              Disconnect Simulator
            </button>
          ) : (
            <button
              type="button"
              onClick={enableDemoMode}
              className="shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-600"
            >
              Connect Simulator
            </button>
          )}
        </Card>
      </div>

      {/* Firmware GATT Spec Summary */}
      <Card>
        <h3 className="text-sm font-bold text-slate-900">ESP32 BLE Firmware Requirements</h3>
        <p className="mt-1 text-xs text-slate-500">
          Compatible with <code className="font-mono text-slate-700">aerion_esp32_ble.ino</code>{' '}
          (UTF-8 string encoding over 128-bit GATT service).
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="font-semibold text-slate-500">Target Advertising Name</div>
            <div className="mt-1 font-mono font-bold text-slate-800">
              {settings.targetDeviceName} (Prefix: {BLE_CONFIG.DEFAULT_DEVICE_PREFIX})
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="font-semibold text-slate-500">Primary GATT Service UUID</div>
            <div className="mt-1 truncate font-mono font-bold text-slate-800">
              {BLE_CONFIG.SERVICE_UUID}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

