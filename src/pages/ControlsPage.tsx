import React, { useState } from 'react';
import { Check, Copy, Gauge, Info, RefreshCw } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { BLE_CONFIG } from '../constants/ble';
import { useAerion } from '../context/AerionContext';

const PRESET_INTERVALS = [2, 5, 10, 15, 30] as const;

export function ControlsPage() {
  const {
    connectionState,
    isDemoMode,
    configuredInterval,
    updateSamplingInterval,
    refreshSamplingInterval,
    pushToast,
  } = useAerion();

  const [customInput, setCustomInput] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [copiedUuid, setCopiedUuid] = useState<string | null>(null);

  const isConnected = connectionState === 'connected';

  const handleApplyInterval = async (seconds: number) => {
    setIsUpdating(true);
    await updateSamplingInterval(seconds);
    setIsUpdating(false);
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(customInput.trim(), 10);
    if (Number.isNaN(parsed) || parsed < 1 || parsed > 300) {
      pushToast(
        'Invalid Interval',
        'Sampling interval must be an integer between 1 and 300 seconds.',
        'warning'
      );
      return;
    }
    await handleApplyInterval(parsed);
    setCustomInput('');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshSamplingInterval();
    setIsRefreshing(false);
  };

  const copyUuid = async (uuid: string) => {
    try {
      await navigator.clipboard.writeText(uuid);
      setCopiedUuid(uuid);
      window.setTimeout(() => setCopiedUuid(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  };

  const linkStateLabel = isDemoMode
    ? 'VIRTUAL_DEMO'
    : isConnected
      ? 'GATT_ACTIVE'
      : 'DISCONNECTED';

  const linkStateClass = isConnected
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : isDemoMode
      ? 'bg-amber-50 text-amber-700 border-amber-200'
      : 'bg-slate-100 text-slate-600 border-slate-200';

  const uuidRows = [
    {
      label: 'Service UUID (128-bit)',
      value: BLE_CONFIG.SERVICE_UUID,
      props: 'PRIMARY SERVICE',
    },
    {
      label: 'Temperature Characteristic UUID',
      value: BLE_CONFIG.TEMPERATURE_CHAR_UUID,
      props: 'READ • NOTIFY',
    },
    {
      label: 'Humidity Characteristic UUID',
      value: BLE_CONFIG.HUMIDITY_CHAR_UUID,
      props: 'READ • NOTIFY',
    },
    {
      label: 'Sampling Interval Characteristic UUID',
      value: BLE_CONFIG.SAMPLING_INTERVAL_CHAR_UUID,
      props: 'READ • WRITE',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Sampling Interval Configuration Card */}
      <Card>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600">
              <Gauge className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Telemetry Sampling Interval</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Current reporting rate:{' '}
                <strong className="font-mono text-slate-800">{configuredInterval} seconds</strong>{' '}
                {isDemoMode
                  ? '(Simulated Timer)'
                  : isConnected
                    ? '(Synced via BLE GATT)'
                    : '(Default Preference)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={(!isConnected && !isDemoMode) || isRefreshing}
            onClick={() => void handleRefresh()}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Read Device Interval
          </button>
        </div>

        {/* Presets */}
        <div className="mt-6">
          <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
            Preset Intervals
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {PRESET_INTERVALS.map((sec) => {
              const selected = configuredInterval === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  disabled={isUpdating}
                  onClick={() => void handleApplyInterval(sec)}
                  className={`min-w-16 rounded-xl px-4 py-2.5 font-mono text-xs font-bold transition disabled:opacity-60 ${
                    selected
                      ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white shadow-sm shadow-sky-500/20'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700'
                  }`}
                >
                  {sec}s
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Input */}
        <form onSubmit={handleCustomSubmit} className="mt-6">
          <label
            htmlFor="custom-interval-input"
            className="block text-[11px] font-bold tracking-wider text-slate-400 uppercase"
          >
            Custom Interval (1 – 300 seconds)
          </label>
          <div className="mt-2 flex flex-col gap-2.5 sm:flex-row">
            <input
              id="custom-interval-input"
              type="number"
              min={1}
              max={300}
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="Enter seconds (1 - 300)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={isUpdating}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {isUpdating ? 'Applying...' : 'Apply Interval'}
            </button>
          </div>
        </form>
      </Card>

      {/* Hardware Protocol Status Card */}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <Info className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Hardware Protocol Status</h2>
              <p className="text-xs text-slate-500">
                AERION ESP32 custom GATT UUID mapping (UTF-8 decimal/integer encoding)
              </p>
            </div>
          </div>

          <span
            className={`rounded-full border px-3 py-1 font-mono text-[11px] font-bold ${linkStateClass}`}
          >
            {linkStateLabel}
          </span>
        </div>

        <div className="mt-5 divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-slate-50/50">
          {uuidRows.map((row) => (
            <div
              key={row.value}
              className="flex flex-col gap-1.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700">{row.label}</span>
                  <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                    {row.props}
                  </span>
                </div>
                <div className="mt-0.5 truncate font-mono text-xs text-slate-500">{row.value}</div>
              </div>
              <button
                type="button"
                onClick={() => void copyUuid(row.value)}
                aria-label={`Copy ${row.label}`}
                className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 sm:self-auto"
              >
                {copiedUuid === row.value ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Copy
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

