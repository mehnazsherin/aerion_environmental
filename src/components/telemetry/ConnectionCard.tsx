import {
  AlertCircle,
  Bluetooth,
  BluetoothConnected,
  BluetoothOff,
  FlaskConical,
  Radar,
  RefreshCw,
  Signal,
} from 'lucide-react';
import type { AerionConnectionState } from '../../types/aerion';
import { Card } from '../ui/Card';

interface ConnectionCardProps {
  state: AerionConnectionState;
  deviceName?: string;
  lastUpdate?: string | null;
  isDemo: boolean;
  samplingInterval: number;
  onConnectTap: () => void;
  onDisconnectTap: () => void;
}

export function ConnectionCard({
  state,
  deviceName,
  lastUpdate,
  isDemo,
  samplingInterval,
  onConnectTap,
  onDisconnectTap,
}: ConnectionCardProps) {
  const isConnected = state === 'connected';
  const isConnecting = state === 'connecting' || state === 'reconnecting';
  const isScanning = state === 'scanning';

  let badgeText = 'DISCONNECTED';
  let badgeClass = 'bg-slate-100 text-slate-600 border-slate-200';
  let dotClass = 'bg-slate-400';
  let iconWrapClass = 'bg-slate-100 text-slate-500';
  let titleText = 'No ESP32 Device Paired';
  let subtitleText = 'Pair via Web Bluetooth or start Demo Mode';
  let StatusIcon = BluetoothOff;

  if (isDemo) {
    badgeText = 'DEMO SIMULATION ACTIVE';
    badgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
    dotClass = 'bg-amber-500 animate-pulse';
    iconWrapClass = 'bg-amber-100 text-amber-600';
    titleText = 'Virtual ESP32 Simulator (AQM-Demo)';
    subtitleText = 'Simulated telemetry stream • Excluded from hardware history';
    StatusIcon = FlaskConical;
  } else {
    switch (state) {
      case 'connected':
        badgeText = 'CONNECTED (LIVE BLE)';
        badgeClass = 'bg-emerald-50 text-emerald-700 border-emerald-200';
        dotClass = 'bg-emerald-500 animate-pulse';
        iconWrapClass = 'bg-emerald-100 text-emerald-600';
        titleText = deviceName || 'ESP32 Air Monitor';
        subtitleText = 'GATT Service active • Live hardware telemetry';
        StatusIcon = BluetoothConnected;
        break;
      case 'connecting':
        badgeText = 'CONNECTING...';
        badgeClass = 'bg-cyan-50 text-cyan-700 border-cyan-200';
        dotClass = 'bg-cyan-500 animate-ping';
        iconWrapClass = 'bg-cyan-100 text-cyan-600';
        titleText = deviceName || 'Discovering GATT Services...';
        subtitleText = 'Establishing Bluetooth Low Energy link';
        StatusIcon = Bluetooth;
        break;
      case 'reconnecting':
        badgeText = 'RECONNECTING...';
        badgeClass = 'bg-amber-50 text-amber-700 border-amber-200';
        dotClass = 'bg-amber-500 animate-pulse';
        iconWrapClass = 'bg-amber-100 text-amber-600';
        titleText = deviceName || 'ESP32 Monitor';
        subtitleText = 'Signal dropped • Attempting automatic re-link';
        StatusIcon = RefreshCw;
        break;
      case 'scanning':
        badgeText = 'SCANNING FOR ESP32...';
        badgeClass = 'bg-sky-50 text-sky-700 border-sky-200';
        dotClass = 'bg-sky-500 animate-ping';
        iconWrapClass = 'bg-sky-100 text-sky-600';
        titleText = 'Searching Nearby BLE Devices';
        subtitleText = 'Select your AQM-* device in the browser prompt';
        StatusIcon = Radar;
        break;
      case 'failed':
        badgeText = 'CONNECTION FAILED';
        badgeClass = 'bg-red-50 text-red-700 border-red-200';
        dotClass = 'bg-red-500';
        iconWrapClass = 'bg-red-100 text-red-600';
        titleText = 'BLE Link Interrupted';
        subtitleText = 'Check ESP32 power/advertising or launch Demo Mode';
        StatusIcon = AlertCircle;
        break;
      default:
        break;
    }
  }

  const formattedTime = lastUpdate
    ? new Date(lastUpdate).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : isDemo
      ? 'Streaming'
      : 'Awaiting data';

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconWrapClass}`}>
            <StatusIcon className={`h-6 w-6 ${state === 'reconnecting' ? 'animate-spin' : ''}`} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase ${badgeClass}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
                {badgeText}
              </span>
            </div>
            <h2 className="mt-1.5 truncate text-base font-bold text-slate-900">{titleText}</h2>
            <p className="text-xs text-slate-500">{subtitleText}</p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isConnected || isDemo ? (
            <button
              type="button"
              onClick={onDisconnectTap}
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-red-600"
            >
              {isDemo ? 'Exit Demo' : 'Disconnect'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isConnecting || isScanning}
              onClick={onConnectTap}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm shadow-sky-500/20 transition hover:from-cyan-600 hover:to-sky-700 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <Bluetooth className="h-3.5 w-3.5" />
              {isConnecting ? 'Connecting...' : isScanning ? 'Scanning...' : 'Pair Device'}
            </button>
          )}
        </div>
      </div>

      {(isConnected || isDemo) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Signal className="h-3.5 w-3.5 text-slate-400" />
              {isDemo ? 'Virtual Signal (-58 dBm)' : 'GATT Link Active'}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              Interval: <strong className="font-mono text-slate-700">{samplingInterval}s</strong>
            </span>
          </div>
          <span className="font-mono text-[11px] text-slate-500">Updated: {formattedTime}</span>
        </div>
      )}
    </Card>
  );
}

