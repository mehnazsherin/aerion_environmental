import React, { useState } from 'react';
import {
  BluetoothConnected,
  Edit3,
  FlaskConical,
  Trash2,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ModalDialog } from '../components/ui/ModalDialog';
import { RangeSlider } from '../components/ui/RangeSlider';
import { Switch } from '../components/ui/Switch';
import { useAerion } from '../context/AerionContext';

export function SettingsPage() {
  const {
    settings,
    updateSettings,
    isDemoMode,
    enableDemoMode,
    disableDemoMode,
    clearHistory,
    history,
  } = useAerion();

  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [deviceNameDraft, setDeviceNameDraft] = useState(settings.targetDeviceName);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const openDeviceModal = () => {
    setDeviceNameDraft(settings.targetDeviceName);
    setDeviceModalOpen(true);
  };

  const saveTargetDevice = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = deviceNameDraft.trim();
    if (trimmed) {
      updateSettings({ targetDeviceName: trimmed });
    }
    setDeviceModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Mode Banner */}
      <Card
        className={
          isDemoMode ? 'border-amber-200 bg-amber-50/40' : 'border-sky-200/80 bg-sky-50/20'
        }
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isDemoMode
                  ? 'bg-amber-100 text-amber-600'
                  : 'bg-sky-100 text-sky-600'
              }`}
            >
              {isDemoMode ? (
                <FlaskConical className="h-5 w-5" />
              ) : (
                <BluetoothConnected className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {isDemoMode ? 'Demo Mode Active' : 'Production Hardware Mode'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                {isDemoMode
                  ? 'Simulating ESP32 telemetry for evaluation without saving to hardware history.'
                  : 'Operating against genuine Web Bluetooth ESP32 hardware.'}
              </p>
            </div>
          </div>

          {isDemoMode ? (
            <button
              type="button"
              onClick={disableDemoMode}
              className="shrink-0 rounded-xl border border-amber-300 bg-white px-4 py-2 text-xs font-bold text-amber-800 transition hover:bg-amber-50"
            >
              Exit Demo
            </button>
          ) : (
            <button
              type="button"
              onClick={enableDemoMode}
              className="shrink-0 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-amber-600"
            >
              Try Demo
            </button>
          )}
        </div>
      </Card>

      {/* Display & Units */}
      <section className="space-y-2.5">
        <h3 className="px-1 text-xs font-bold tracking-wider text-slate-400 uppercase">
          Display &amp; Units
        </h3>
        <Card className="space-y-4">
          <Switch
            checked={settings.isFahrenheit}
            onChange={(val) => updateSettings({ isFahrenheit: val })}
            label="Fahrenheit Unit (°F)"
            description="Show telemetry gauges, charts, and alerts in °F instead of °C"
          />
        </Card>
      </section>

      {/* BLE Connectivity */}
      <section className="space-y-2.5">
        <h3 className="px-1 text-xs font-bold tracking-wider text-slate-400 uppercase">
          BLE Connectivity
        </h3>
        <Card className="divide-y divide-slate-100 p-0">
          <div className="p-5">
            <Switch
              checked={settings.autoReconnect}
              onChange={(val) => updateSettings({ autoReconnect: val })}
              label="Auto-Reconnect"
              description="Attempt automatic GATT re-link (up to 3 retries) upon unexpected signal drop"
            />
          </div>

          <div className="p-5">
            <Switch
              checked={settings.filterAerionOnly}
              onChange={(val) => updateSettings({ filterAerionOnly: val })}
              label="Filter Aerion Devices (AQM-)"
              description="Only show devices advertising with the AQM- name prefix during BLE discovery"
            />
          </div>

          <div className="flex items-center justify-between gap-4 p-5">
            <div>
              <div className="text-sm font-semibold text-slate-800">Default Target Device</div>
              <div className="mt-0.5 font-mono text-xs text-slate-500">
                {settings.targetDeviceName}
              </div>
            </div>
            <button
              type="button"
              onClick={openDeviceModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit
            </button>
          </div>
        </Card>
      </section>

      {/* Environmental Alerts */}
      <section className="space-y-2.5">
        <h3 className="px-1 text-xs font-bold tracking-wider text-slate-400 uppercase">
          Environmental Alerts
        </h3>
        <Card className="space-y-5">
          <Switch
            checked={settings.alertsEnabled}
            onChange={(val) => updateSettings({ alertsEnabled: val })}
            label="Enable Threshold Alerts"
            description="Trigger dashboard alerts when temperature or humidity exceed safety bounds"
          />

          <div className="space-y-5 border-t border-slate-100 pt-5">
            <RangeSlider
              label="High Temperature Threshold"
              value={settings.highTempThreshold}
              min={25}
              max={45}
              step={0.5}
              unit="°C"
              onChange={(val) => updateSettings({ highTempThreshold: val })}
            />

            <RangeSlider
              label="Low Temperature Threshold"
              value={settings.lowTempThreshold}
              min={5}
              max={20}
              step={0.5}
              unit="°C"
              onChange={(val) => updateSettings({ lowTempThreshold: val })}
            />

            <RangeSlider
              label="High Humidity Threshold"
              value={settings.highHumidityThreshold}
              min={50}
              max={95}
              step={1}
              unit="%"
              onChange={(val) => updateSettings({ highHumidityThreshold: val })}
            />
          </div>
        </Card>
      </section>

      {/* Data Management */}
      <section className="space-y-2.5">
        <h3 className="px-1 text-xs font-bold tracking-wider text-slate-400 uppercase">
          Data Management
        </h3>
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-sm font-bold text-red-600">Clear Stored History</div>
            <p className="mt-0.5 text-xs text-slate-500">
              Deletes all locally saved genuine telemetry records ({isDemoMode ? 0 : history.length}{' '}
              stored in browser).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear History
          </button>
        </Card>
      </section>

      {/* About AERION */}
      <div className="py-4 text-center">
        <div className="text-xs font-bold tracking-wide text-slate-500">AERION IoT v1.0.0</div>
        <div className="mt-0.5 text-[11px] text-slate-400">
          Intelligent Air Monitoring Platform • Web Bluetooth GATT Client
        </div>
      </div>

      {/* Edit Target Device Modal */}
      <ModalDialog
        open={deviceModalOpen}
        onClose={() => setDeviceModalOpen(false)}
        title="Target Device Name"
        description="Configure your expected ESP32 BLE advertising name."
      >
        <form onSubmit={saveTargetDevice} className="space-y-4">
          <div>
            <label htmlFor="target-device-input" className="block text-xs font-semibold text-slate-700">
              Device Name
            </label>
            <input
              id="target-device-input"
              type="text"
              autoFocus
              value={deviceNameDraft}
              onChange={(e) => setDeviceNameDraft(e.target.value)}
              placeholder="e.g. AQM-Meha"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDeviceModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
            >
              Save
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Confirm Clear History Modal */}
      <ModalDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="Clear Stored Telemetry?"
        description="This permanently removes all saved genuine sensor readings from local storage."
      >
        <div className="flex justify-end gap-2">
          <button
            type="button"
            autoFocus
            onClick={() => setClearConfirmOpen(false)}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              clearHistory();
              setClearConfirmOpen(false);
            }}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
          >
            Delete History
          </button>
        </div>
      </ModalDialog>
    </div>
  );
}

