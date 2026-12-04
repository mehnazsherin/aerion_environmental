import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useAerion } from '../../context/AerionContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useAerion();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[min(23rem,calc(100dvw-2rem))] flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const styleMap = {
          info: {
            border: 'border-sky-200',
            bg: 'bg-white',
            iconColor: 'text-sky-600',
            Icon: Info,
          },
          success: {
            border: 'border-emerald-200',
            bg: 'bg-white',
            iconColor: 'text-emerald-600',
            Icon: CheckCircle2,
          },
          warning: {
            border: 'border-amber-200',
            bg: 'bg-amber-50/95',
            iconColor: 'text-amber-600',
            Icon: AlertTriangle,
          },
          danger: {
            border: 'border-red-200',
            bg: 'bg-red-50/95',
            iconColor: 'text-red-600',
            Icon: XCircle,
          },
        }[toast.severity];

        const Icon = styleMap.Icon;

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${styleMap.border} ${styleMap.bg} p-3.5 shadow-lg backdrop-blur-sm`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${styleMap.iconColor}`} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="text-xs font-bold text-slate-900">{toast.title}</p>
                {toast.isDemo && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold tracking-wide text-amber-800 uppercase">
                    Demo
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{toast.body}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

