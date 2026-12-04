export interface MetricStatus {
  label: string;
  badgeClass: string;
}

export function getTemperatureStatus(tempC: number | null): MetricStatus {
  if (tempC === null) {
    return {
      label: 'NO DATA',
      badgeClass: 'bg-slate-100 text-slate-500',
    };
  }
  if (tempC < 18) {
    return {
      label: 'COOL',
      badgeClass: 'bg-cyan-50 text-cyan-700 border border-cyan-200',
    };
  }
  if (tempC <= 26) {
    return {
      label: 'OPTIMAL',
      badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    };
  }
  return {
    label: 'HIGH',
    badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200',
  };
}

export function getHumidityStatus(humidity: number | null): MetricStatus {
  if (humidity === null) {
    return {
      label: 'NO DATA',
      badgeClass: 'bg-slate-100 text-slate-500',
    };
  }
  if (humidity < 35) {
    return {
      label: 'DRY',
      badgeClass: 'bg-amber-50 text-amber-700 border border-amber-200',
    };
  }
  if (humidity <= 60) {
    return {
      label: 'COMFORT',
      badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    };
  }
  return {
    label: 'HUMID',
    badgeClass: 'bg-cyan-50 text-cyan-700 border border-cyan-200',
  };
}

