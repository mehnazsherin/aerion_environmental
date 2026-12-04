import { useEffect, useState } from 'react';
import {
  Activity,
  BluetoothSearching,
  Droplets,
  FlaskConical,
  Pause,
  Play,
  PlayCircle,
  ShieldCheck,
  ShieldAlert,
  Thermometer,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { BLE_CONFIG } from '../constants/ble';
import { useAerion } from '../context/AerionContext';
import type { SensorReading } from '../types/aerion';
import { getHumidityStatus, getTemperatureStatus } from '../utils/sensorStatus';

export function LiveMonitoringPage() {
  const {
    connectionState,
    isDemoMode,
    enableDemoMode,
    history,
    latestReading,
    movingAverage,
    configuredInterval,
    isLiveFeedPaused,
    setLiveFeedPaused,
    formatTemp,
    tempUnit,
    settings,
    setActiveModule,
  } = useAerion();

  // Freeze snapshot when user pauses live feed display
  const [pausedSnapshot, setPausedSnapshot] = useState<SensorReading[] | null>(null);

  useEffect(() => {
    if (isLiveFeedPaused && pausedSnapshot === null) {
      setPausedSnapshot(history);
    } else if (!isLiveFeedPaused && pausedSnapshot !== null) {
      setPausedSnapshot(null);
    }
  }, [isLiveFeedPaused, history, pausedSnapshot]);

  const displayedHistory = isLiveFeedPaused && pausedSnapshot ? pausedSnapshot : history;
  const activeLatest =
    displayedHistory.length > 0 ? displayedHistory[displayedHistory.length - 1] : latestReading;

  const streamWindow = displayedHistory.slice(-25);
  const chartData = streamWindow.map((r, idx) => ({
    index: idx + 1,
    time: new Date(r.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    temp: Number(formatTemp(r.temperature).toFixed(1)),
    humidity: Number(r.humidity.toFixed(1)),
  }));

  const tempStatus = getTemperatureStatus(activeLatest?.temperature ?? null);
  const humStatus = getHumidityStatus(activeLatest?.humidity ?? null);

  const isThresholdBreached =
    activeLatest !== null &&
    (activeLatest.temperature >= settings.highTempThreshold ||
      activeLatest.temperature <= settings.lowTempThreshold ||
      activeLatest.humidity >= settings.highHumidityThreshold);

  const hasStream = connectionState === 'connected' || isDemoMode || displayedHistory.length > 0;

  return (
    <div className="space-y-6">
      {/* Live Stream Control Header */}
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                isDemoMode
                  ? 'bg-amber-50 text-amber-600'
                  : connectionState === 'connected'
                    ? 'bg-emerald-50 text-emerald-600'
                    : 'bg-slate-100 text-slate-500'
              }`}
            >
              {isDemoMode ? <FlaskConical className="h-5 w-5" /> : <Activity className="h-5 w-5" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  {isDemoMode
                    ? 'Simulated Real-Time Feed'
                    : connectionState === 'connected'
                      ? 'Live BLE GATT Telemetry Stream'
                      : 'Telemetry Stream Standby'}
                </h2>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    isLiveFeedPaused
                      ? 'bg-slate-200 text-slate-700'
                      : isDemoMode
                        ? 'bg-amber-100 text-amber-800'
                        : connectionState === 'connected'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {isLiveFeedPaused
                    ? 'Feed Paused'
                    : isDemoMode
                      ? 'Demo Mode'
                      : connectionState === 'connected'
                        ? 'Live Notify'
                        : 'Offline'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Sampling interval: <strong className="font-mono">{configuredInterval}s</strong> •
                Moving average window: {BLE_CONFIG.MOVING_AVERAGE_WINDOW} samples
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasStream && (
              <button
                type="button"
                onClick={() => setLiveFeedPaused(!isLiveFeedPaused)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                  isLiveFeedPaused
                    ? 'border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isLiveFeedPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    Resume Feed
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    Pause Feed
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveModule('controls')}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Adjust Interval
            </button>
          </div>
        </div>
      </Card>

      {!hasStream ? (
        <Card padding="lg" className="py-12 text-center">
          <h3 className="text-base font-bold text-slate-900">No Active Telemetry Stream</h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Pair your ESP32 monitor or launch Demo Mode to observe real-time temperature and humidity updates.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setActiveModule('devices')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2 text-xs font-bold text-white"
            >
              <BluetoothSearching className="h-4 w-4" />
              Connect ESP32
            </button>
            <button
              type="button"
              onClick={enableDemoMode}
              className="inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-bold text-sky-700"
            >
              <PlayCircle className="h-4 w-4" />
              Launch Demo
            </button>
          </div>
        </Card>
      ) : (
        <>
          {/* Real-Time Readouts */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card padding="sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Thermometer className="h-4 w-4 text-orange-500" />
                  Temperature
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tempStatus.badgeClass}`}>
                  {tempStatus.label}
                </span>
              </div>
              <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {activeLatest ? `${formatTemp(activeLatest.temperature).toFixed(1)}${tempUnit}` : '--'}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {activeLatest?.isDemo ? 'Simulated sensor value' : 'Live BLE characteristic'}
              </div>
            </Card>

            <Card padding="sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <Droplets className="h-4 w-4 text-cyan-600" />
                  Humidity
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${humStatus.badgeClass}`}>
                  {humStatus.label}
                </span>
              </div>
              <div className="mt-2 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {activeLatest ? `${activeLatest.humidity.toFixed(1)}%` : '--'}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {activeLatest?.isDemo ? 'Simulated humidity' : 'Relative humidity'}
              </div>
            </Card>

            <Card padding="sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">5-Sample Moving Avg</span>
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                  N={movingAverage.sampleCount}
                </span>
              </div>
              <div className="mt-2 font-mono text-xl font-extrabold text-slate-900 tabular-nums">
                {movingAverage.temperature !== null && movingAverage.humidity !== null
                  ? `${formatTemp(movingAverage.temperature).toFixed(1)}${tempUnit} / ${movingAverage.humidity.toFixed(1)}%`
                  : '--'}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                Noise-smoothed rolling window
              </div>
            </Card>

            <Card padding="sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Threshold Guard</span>
                {isThresholdBreached ? (
                  <ShieldAlert className="h-4 w-4 text-amber-500" />
                ) : (
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                )}
              </div>
              <div className="mt-2 text-lg font-extrabold text-slate-900">
                {isThresholdBreached ? 'Threshold Exceeded' : 'Within Safe Bounds'}
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                Caps: {settings.lowTempThreshold}–{settings.highTempThreshold}°C • ≤
                {settings.highHumidityThreshold}%
              </div>
            </Card>
          </div>

          {/* Live Dual-Line Chart */}
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Real-Time Telemetry Stream (Last {chartData.length} Samples)
                </h3>
                <p className="text-xs text-slate-500">
                  Updates automatically as new GATT notifications or simulated ticks arrive
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-orange-600">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
                  Temp ({tempUnit})
                </span>
                <span className="inline-flex items-center gap-1.5 text-cyan-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
                  Humidity (%)
                </span>
              </div>
            </div>

            <div className="h-64 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={28}
                  />
                  <YAxis
                    yAxisId="temp"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    domain={['auto', 'auto']}
                  />
                  <YAxis
                    yAxisId="hum"
                    orientation="right"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    domain={[0, 100]}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    yAxisId="temp"
                    type="monotone"
                    dataKey="temp"
                    name={`Temperature (${tempUnit})`}
                    stroke="#f97316"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    yAxisId="hum"
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity (%)"
                    stroke="#06b6d4"
                    strokeWidth={2.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Live Packet Feed Table */}
          <Card padding="none" className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">Incoming Telemetry Feed</h3>
            </div>
            <div className="max-h-80 overflow-x-auto overflow-y-auto aerion-scroll">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  <tr>
                    <th className="px-5 py-2.5">Timestamp</th>
                    <th className="px-5 py-2.5">Source</th>
                    <th className="px-5 py-2.5">Temperature</th>
                    <th className="px-5 py-2.5">Humidity</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {[...displayedHistory]
                    .reverse()
                    .slice(0, 20)
                    .map((r) => {
                      const tStat = getTemperatureStatus(r.temperature);
                      return (
                        <tr key={r.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-2.5 font-mono text-slate-600 tabular-nums">
                            {new Date(r.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </td>
                          <td className="px-5 py-2.5">
                            <span
                              className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                r.isDemo
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {r.sourceLabel}
                            </span>
                          </td>
                          <td className="px-5 py-2.5 font-mono font-bold text-slate-900 tabular-nums">
                            {formatTemp(r.temperature).toFixed(1)}
                            {tempUnit}
                          </td>
                          <td className="px-5 py-2.5 font-mono font-bold text-sky-600 tabular-nums">
                            {r.humidity.toFixed(1)}%
                          </td>
                          <td className="px-5 py-2.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tStat.badgeClass}`}
                            >
                              {tStat.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

