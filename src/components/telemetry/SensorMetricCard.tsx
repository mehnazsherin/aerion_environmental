import type { LucideIcon } from 'lucide-react';
import { Card } from '../ui/Card';
import { CircularGauge } from './CircularGauge';

interface SensorMetricCardProps {
  title: string;
  value: number | null;
  unit: string;
  min: number;
  max: number;
  recordedMin: number | null;
  recordedMax: number | null;
  gradientColors: [string, string];
  icon: LucideIcon;
  iconColorClass: string;
  status: string;
  statusBadgeClass: string;
  isDemo?: boolean;
}

export function SensorMetricCard({
  title,
  value,
  unit,
  min,
  max,
  recordedMin,
  recordedMax,
  gradientColors,
  icon: Icon,
  iconColorClass,
  status,
  statusBadgeClass,
  isDemo = false,
}: SensorMetricCardProps) {
  const hasData = value !== null;

  return (
    <Card className="flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className={`flex h-8 w-8 items-center justify-center rounded-lg bg-slate-50 ${iconColorClass}`}>
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-800">{title}</h3>
            {hasData && (
              <span
                className={`text-[10px] font-semibold ${
                  isDemo ? 'text-amber-600' : 'text-emerald-600'
                }`}
              >
                {isDemo ? 'Simulated Reading' : 'Live BLE Sensor'}
              </span>
            )}
          </div>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase ${statusBadgeClass}`}
        >
          {status}
        </span>
      </div>

      <div className="my-4 flex justify-center">
        <CircularGauge
          value={value ?? 0}
          min={min}
          max={max}
          unit={unit}
          label={title}
          gradientColors={gradientColors}
          hasData={hasData}
        />
      </div>

      <div className="grid grid-cols-2 divide-x divide-slate-100 border-t border-slate-100 pt-3 text-center">
        <div>
          <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">MIN</div>
          <div className="mt-0.5 font-mono text-xs font-bold text-slate-700 tabular-nums">
            {recordedMin !== null ? `${recordedMin.toFixed(1)}${unit}` : '--'}
          </div>
        </div>
        <div>
          <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">MAX</div>
          <div className="mt-0.5 font-mono text-xs font-bold text-slate-700 tabular-nums">
            {recordedMax !== null ? `${recordedMax.toFixed(1)}${unit}` : '--'}
          </div>
        </div>
      </div>
    </Card>
  );
}

