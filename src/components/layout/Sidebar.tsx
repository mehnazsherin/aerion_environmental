import { useEffect, useRef } from 'react';
import {
  Activity,
  BluetoothConnected,
  BluetoothOff,
  BluetoothSearching,
  FlaskConical,
  LayoutDashboard,
  LineChart,
  Settings,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAerion } from '../../context/AerionContext';
import type { NavModuleId } from '../../types/aerion';

export const NAV_ITEMS: Array<{
  id: NavModuleId;
  label: string;
  description: string;
  Icon: typeof LayoutDashboard;
}> = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    description: 'Overview & telemetry',
    Icon: LayoutDashboard,
  },
  {
    id: 'devices',
    label: 'Device Manager',
    description: 'ESP32 BLE pairing',
    Icon: BluetoothSearching,
  },
  {
    id: 'monitoring',
    label: 'Live Monitoring',
    description: 'Real-time stream',
    Icon: Activity,
  },
  {
    id: 'analytics',
    label: 'Analytics',
    description: 'Historical trends',
    Icon: LineChart,
  },
  {
    id: 'controls',
    label: 'Controls',
    description: 'Sampling interval',
    Icon: SlidersHorizontal,
  },
  {
    id: 'settings',
    label: 'Settings',
    description: 'Preferences & alerts',
    Icon: Settings,
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

function SidebarContent({ onItemSelect }: { onItemSelect?: () => void }) {
  const {
    activeModule,
    setActiveModule,
    connectionState,
    connectedDevice,
    isDemoMode,
    enableDemoMode,
    disableDemoMode,
  } = useAerion();

  const handleNav = (id: NavModuleId) => {
    setActiveModule(id);
    onItemSelect?.();
  };

  return (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div>
        {/* Brand Identity */}
        <div className="flex items-center gap-3 px-2 pb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-sky-600 shadow-sm shadow-sky-500/25">
            <span className="h-3.5 w-3.5 rounded-full bg-white/95 shadow-inner" />
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-widest text-slate-900">AERION</div>
            <div className="text-[11px] font-medium text-slate-400">ESP32 Air Monitoring</div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary modules" className="space-y-1">
          {NAV_ITEMS.map(({ id, label, description, Icon }) => {
            const isActive = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleNav(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all focus-visible:outline-2 focus-visible:outline-sky-600 ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-50 to-sky-50 text-sky-700 ring-1 ring-sky-200/80'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? 'bg-gradient-to-br from-cyan-500 to-sky-600 text-white shadow-sm shadow-sky-500/25'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/70 group-hover:text-slate-700'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{label}</div>
                  <div
                    className={`truncate text-[11px] ${
                      isActive ? 'text-sky-600/80' : 'text-slate-400'
                    }`}
                  >
                    {description}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Connection / Demo Quick Status Card */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
        <div className="flex items-center gap-2.5">
          {isDemoMode ? (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
              <FlaskConical className="h-4 w-4" />
            </span>
          ) : connectionState === 'connected' ? (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-600">
              <BluetoothConnected className="h-4 w-4" />
            </span>
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-slate-500">
              <BluetoothOff className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-bold text-slate-800">
              {isDemoMode
                ? 'Demo Simulator'
                : connectionState === 'connected'
                  ? connectedDevice?.name || 'ESP32 Connected'
                  : 'Hardware Offline'}
            </div>
            <div className="truncate text-[11px] text-slate-500">
              {isDemoMode
                ? 'Simulated readings active'
                : connectionState === 'connected'
                  ? 'Live BLE GATT stream'
                  : 'Ready to pair ESP32'}
            </div>
          </div>
        </div>

        <div className="mt-3">
          {isDemoMode ? (
            <button
              type="button"
              onClick={disableDemoMode}
              className="w-full rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-50"
            >
              Exit Demo Mode
            </button>
          ) : connectionState === 'connected' ? (
            <button
              type="button"
              onClick={() => handleNav('devices')}
              className="w-full rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
            >
              Manage Device
            </button>
          ) : (
            <button
              type="button"
              onClick={enableDemoMode}
              className="w-full rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Launch Demo Mode
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (mobileOpen && !dialog.open) {
      dialog.showModal();
    } else if (!mobileOpen && dialog.open) {
      dialog.close();
    }
  }, [mobileOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const handleClose = () => onMobileClose();
    dialog.addEventListener('close', handleClose);

    const mq = window.matchMedia('(min-width: 1024px)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches && dialog.open) {
        onMobileClose();
      }
    };
    mq.addEventListener('change', handleMediaChange);

    return () => {
      dialog.removeEventListener('close', handleClose);
      mq.removeEventListener('change', handleMediaChange);
    };
  }, [onMobileClose]);

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-dvh overflow-y-auto aerion-scroll">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile native <dialog> navigation drawer */}
      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        aria-label="Navigation drawer"
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            onMobileClose();
          }
        }}
        className="m-0 h-dvh max-h-dvh w-72 max-w-[82dvw] border-r border-slate-200 bg-white p-0 shadow-2xl"
      >
        <div className="relative h-full">
          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close navigation menu"
            autoFocus
            className="absolute top-4 right-4 z-10 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-sky-600"
          >
            <X className="h-5 w-5" />
          </button>
          <SidebarContent onItemSelect={onMobileClose} />
        </div>
      </dialog>
    </>
  );
}
