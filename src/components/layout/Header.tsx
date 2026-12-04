import { useEffect, useState } from 'react';
import { Bell, BluetoothConnected, FlaskConical, Menu, Trash2 } from 'lucide-react';
import { useAerion } from '../../context/AerionContext';
import { ModalDialog } from '../ui/ModalDialog';
import { NAV_ITEMS } from './Sidebar';

interface HeaderProps {
  onOpenMobileMenu: () => void;
  mobileMenuOpen: boolean;
}

export function Header({ onOpenMobileMenu, mobileMenuOpen }: HeaderProps) {
  const {
    activeModule,
    isDemoMode,
    connectionState,
    connectedDevice,
    alertHistory,
    clearAlertHistory,
    settings,
    setActiveModule,
  } = useAerion();

  const [now, setNow] = useState(() => new Date());
  const [alertsOpen, setAlertsOpen] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const currentItem = NAV_ITEMS.find((item) => item.id === activeModule) ?? NAV_ITEMS[0];
  const dateLabel = now.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
  const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onOpenMobileMenu}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                  {currentItem.label}
                </h1>
                {isDemoMode ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-amber-800 uppercase">
                    <FlaskConical className="h-3 w-3" />
                    Simulated Demo
                  </span>
                ) : connectionState === 'connected' ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
                    <BluetoothConnected className="h-3 w-3" />
                    Live BLE
                  </span>
                ) : null}
              </div>
              <p className="truncate text-xs text-slate-500">
                {dateLabel} • {timeLabel}
                {connectedDevice && !isDemoMode && connectionState === 'connected'
                  ? ` • ${connectedDevice.name}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveModule('devices')}
              className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700 sm:inline-flex"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isDemoMode
                    ? 'bg-amber-500'
                    : connectionState === 'connected'
                      ? 'bg-emerald-500'
                      : 'bg-slate-400'
                }`}
              />
              {isDemoMode
                ? 'Demo Active'
                : connectionState === 'connected'
                  ? connectedDevice?.name || 'Connected'
                  : 'Connect ESP32'}
            </button>

            <button
              type="button"
              onClick={() => setAlertsOpen(true)}
              aria-label="View threshold alerts and activity"
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-sky-600"
            >
              <Bell className="h-4.5 w-4.5" />
              {alertHistory.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sky-600 px-1 text-[10px] font-bold text-white">
                  {alertHistory.length > 9 ? '9+' : alertHistory.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <ModalDialog
        open={alertsOpen}
        onClose={() => setAlertsOpen(false)}
        title="Threshold Alerts & Activity"
        description={
          settings.alertsEnabled
            ? `Alerts active: Temp ${settings.lowTempThreshold}°C – ${settings.highTempThreshold}°C • Humidity ≥ ${settings.highHumidityThreshold}%`
            : 'Threshold alerts are currently disabled in Settings.'
        }
      >
        <div className="space-y-3">
          {alertHistory.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm font-semibold text-slate-700">No alerts recorded yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Threshold notifications and BLE connection events will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className="max-h-72 space-y-2 overflow-y-auto pr-1 aerion-scroll">
                {alertHistory.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">{item.title}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {new Date(item.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{item.body}</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={clearAlertHistory}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear log
                </button>
              </div>
            </>
          )}
        </div>
      </ModalDialog>
    </>
  );
}

