import { useId } from 'react';

interface CircularGaugeProps {
  value: number;
  min: number;
  max: number;
  unit: string;
  label: string;
  gradientColors: [string, string];
  size?: number;
  hasData?: boolean;
}

export function CircularGauge({
  value,
  min,
  max,
  unit,
  label,
  gradientColors,
  size = 148,
  hasData = true,
}: CircularGaugeProps) {
  const gradId = useId();
  const strokeWidth = size * 0.085;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // 270-degree sweep matching reference CircularGauge (startAngle 135°, sweepAngle 270°)
  const arcFraction = 270 / 360;
  const arcLength = circumference * arcFraction;

  const clamped = Math.max(min, Math.min(max, value));
  const progress = hasData ? (clamped - min) / (max - min || 1) : 0;
  const filledLength = arcLength * progress;

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        aria-label={`${label}: ${hasData ? `${value.toFixed(1)} ${unit}` : 'No data'}`}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={gradientColors[0]} />
            <stop offset="100%" stopColor={gradientColors[1]} />
          </linearGradient>
        </defs>

        {/* Background 270° Arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
          transform={`rotate(135 ${center} ${center})`}
        />

        {/* Active Progress Arc */}
        {hasData && progress > 0 && (
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${filledLength} ${circumference}`}
            transform={`rotate(135 ${center} ${center})`}
            className="transition-[stroke-dasharray] duration-500 ease-out"
          />
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-1">
        <span className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
          {hasData ? value.toFixed(1) : '--'}
        </span>
        <span className="text-xs font-semibold text-slate-500">{unit}</span>
        <span className="mt-0.5 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          {label}
        </span>
      </div>
    </div>
  );
}

