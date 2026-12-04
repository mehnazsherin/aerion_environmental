import { useMemo, useState } from 'react';
import {
  Download,
  Droplets,
  FlaskConical,
  LineChart as LineChartIcon,
  PlayCircle,
  Thermometer,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { useAerion } from '../context/AerionContext';

type Timeframe = '1h' | '6h' | '24h' | '7d';

const TIMEFRAME_OPTIONS: Array<{ id: Timeframe; label: string; ms: number }> = [
  { id: '1h', label: '1 Hour', ms: 60 * 60 * 1000 },
  { id: '6h', label: '6 Hours', ms: 6 * 60 * 60 * 1000 },
  { id: '24h', label: '24 Hours', ms: 24 * 60 * 60 * 1000 },
  { id: '7d', label: '7 Days', ms: 7 * 24 * 60 * 60 * 1000 },
];

export function AnalyticsPage() {
  const { history, isDemoMode, enableDemoMode, formatTemp, tempUnit, pushToast } = useAerion();
  const [timeframe, setTimeframe] = useState<Timeframe>('1h');

  const filtered = useMemo(() => {
    const now = Date.now();
    const limitMs = TIMEFRAME_OPTIONS.find((t) => t.id === timeframe)?.ms ?? 3600_000;
    return history.filter((r) => now - new Date(r.timestamp).getTime() <= limitMs);
  }, [history, timeframe]);

  const summary = useMemo(() => {
    if (filtered.length === 0) return null;
    const temps = filtered.map((r) => formatTemp(r.temperature));
    const hums = filtered.map((r) => r.humidity);
    return {
      minT: Math.min(...temps),
      maxT: Math.max(...temps),
      avgT: temps.reduce((a, b) => a + b, 0) / temps.length,
      minH: Math.min(...hums),
      maxH: Math.max(...hums),
      avgH: hums.reduce((a, b) => a + b, 0) / hums.length,
    };
  }, [filtered, formatTemp]);

  const chartData = useMemo(
    () =>
      filtered.map((r, i) => ({
        sample: `#${i + 1}`,
        time: new Date(r.timestamp).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        temperature: Number(formatTemp(r.temperature).toFixed(1)),
        humidity: Number(r.humidity.toFixed(1)),
      })),
    [filtered, formatTemp]
  );

  const exportCsv = () => {
    if (filtered.length === 0) return;
    const header = `timestamp,temperature_${tempUnit === '°F' ? 'F' : 'C'},humidity_pct,source\n`;
    const rows = filtered
      .map(
        (r) =>
          `${r.timestamp},${formatTemp(r.temperature).toFixed(2)},${r.humidity.toFixed(2)},${r.sourceLabel}`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `aerion-telemetry-${isDemoMode ? 'demo' : 'hardware'}-${timeframe}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast('CSV Exported', `Downloaded ${filtered.length} telemetry samples.`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Timeframe & Actions Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Timeframe">
          {TIMEFRAME_OPTIONS.map((opt) => {
            const active = timeframe === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTimeframe(opt.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-gradient-to-r from-cyan-500 to-sky-600 text-white shadow-sm shadow-sky-500/20'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {isDemoMode && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">
              <FlaskConical className="h-3.5 w-3.5" />
              Simulated Dataset
            </span>
          )}
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {filtered.length === 0 || !summary ? (
        <Card padding="lg" className="py-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <LineChartIcon className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900">No History For This Period</h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            Keep your ESP32 connected via BLE to accumulate stored readings, or launch Demo Mode to inspect simulated trend analytics.
          </p>
          {!isDemoMode && (
            <button
              type="button"
              onClick={enableDemoMode}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100"
            >
              <PlayCircle className="h-4 w-4" />
              Launch Demo Mode
            </button>
          )}
        </Card>
      ) : (
        <>
          {/* Statistics Summary Card */}
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wider text-slate-400 uppercase">
                Period Summary ({filtered.length} samples)
              </h2>
              <span className="text-[11px] font-semibold text-slate-500">
                {isDemoMode ? 'Virtual Simulator Data' : 'Persisted Hardware Data'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Min Temp</div>
                <div className="mt-1 font-mono text-base font-extrabold text-slate-900 tabular-nums">
                  {summary.minT.toFixed(1)}
                  {tempUnit}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Avg Temp</div>
                <div className="mt-1 font-mono text-base font-extrabold text-orange-600 tabular-nums">
                  {summary.avgT.toFixed(1)}
                  {tempUnit}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Max Temp</div>
                <div className="mt-1 font-mono text-base font-extrabold text-slate-900 tabular-nums">
                  {summary.maxT.toFixed(1)}
                  {tempUnit}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Min Hum</div>
                <div className="mt-1 font-mono text-base font-extrabold text-slate-900 tabular-nums">
                  {summary.minH.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Avg Hum</div>
                <div className="mt-1 font-mono text-base font-extrabold text-sky-600 tabular-nums">
                  {summary.avgH.toFixed(1)}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3 text-center">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Max Hum</div>
                <div className="mt-1 font-mono text-base font-extrabold text-slate-900 tabular-nums">
                  {summary.maxH.toFixed(1)}%
                </div>
              </div>
            </div>
          </Card>

          {/* Temperature Chart */}
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-500">
                <Thermometer className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Temperature Trend ({tempUnit})</h3>
                <p className="text-xs text-slate-500">Historical thermal curve</p>
              </div>
            </div>

            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tempAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={30}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    domain={[
                      (dataMin: number) => Math.floor(Math.min(tempUnit === '°F' ? 50 : 10, dataMin - 2)),
                      (dataMax: number) => Math.ceil(Math.max(tempUnit === '°F' ? 100 : 40, dataMax + 2)),
                    ]}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 8px 20px rgba(15,23,42,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="temperature"
                    name={`Temperature (${tempUnit})`}
                    stroke="#f97316"
                    strokeWidth={2.5}
                    fill="url(#tempAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Humidity Chart */}
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-50 text-cyan-600">
                <Droplets className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Humidity Trend (%)</h3>
                <p className="text-xs text-slate-500">Relative humidity history</p>
              </div>
            </div>

            <div className="h-60 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="humAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0284c7" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="time"
                    tick={{ fontSize: 10, fill: '#94a3b8' }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={30}
                  />
                  <YAxis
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
                  <Area
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity (%)"
                    stroke="#0284c7"
                    strokeWidth={2.5}
                    fill="url(#humAreaGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
