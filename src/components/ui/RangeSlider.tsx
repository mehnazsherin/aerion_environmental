import React, { useId } from 'react';

interface RangeSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function RangeSlider({
  label,
  value,
  min,
  max,
  step = 0.5,
  unit = '',
  onChange,
}: RangeSliderProps) {
  const id = useId();
  const progress = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-semibold text-slate-700">
          {label}
        </label>
        <span className="rounded-lg bg-sky-50 px-2.5 py-0.5 font-mono text-sm font-bold text-sky-700 tabular-nums">
          {value.toFixed(1)}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value.toFixed(1)} ${unit}`}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ '--slider-progress': `${progress}%` } as React.CSSProperties}
        className="aerion-slider"
      />
      <div className="flex justify-between text-[11px] font-medium text-slate-400">
        <span>
          {min}
          {unit}
        </span>
        <span>
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
}

