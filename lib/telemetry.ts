import type { PondStatus, WaterTelemetry, TelemetryMetricKey } from '@/lib/types';

// ============================================================================
// IOT TELEMETRY EVALUATION & THRESHOLDS
// ============================================================================

export const METRIC_META: Record<
  TelemetryMetricKey,
  { label: string; unit: string; decimals: number; safeText: string }
> = {
  ph: {
    label: 'pH Air',
    unit: '',
    decimals: 1,
    safeText: 'Aman 6,5 – 8,5',
  },
  temperatureC: {
    label: 'Suhu Air',
    unit: '°C',
    decimals: 1,
    safeText: 'Aman 26 – 32 °C',
  },
  dissolvedOxygenMgL: {
    label: 'Oksigen Terlarut (DO)',
    unit: 'mg/L',
    decimals: 1,
    safeText: 'Minimal 5,0 mg/L',
  },
  turbidityNtu: {
    label: 'Kekeruhan',
    unit: 'NTU',
    decimals: 1,
    safeText: 'Maksimal 8,0 NTU',
  },
  tdsPpm: {
    label: 'TDS',
    unit: 'ppm',
    decimals: 0,
    safeText: 'Maksimal 500 ppm',
  },
};

export function evaluateMetric(key: TelemetryMetricKey, value: number): PondStatus {
  switch (key) {
    case 'ph':
      if (value >= 6.5 && value <= 8.5) return 'Baik';
      if ((value >= 6.0 && value < 6.5) || (value > 8.5 && value <= 9.0)) return 'Perhatian';
      return 'Kritis';

    case 'temperatureC':
      if (value >= 26.0 && value <= 32.0) return 'Baik';
      if ((value >= 24.0 && value < 26.0) || (value > 32.0 && value <= 34.0)) return 'Perhatian';
      return 'Kritis';

    case 'dissolvedOxygenMgL':
      if (value >= 5.0) return 'Baik';
      if (value >= 4.0 && value < 5.0) return 'Perhatian';
      return 'Kritis';

    case 'turbidityNtu':
      if (value <= 8.0) return 'Baik';
      if (value > 8.0 && value <= 25.0) return 'Perhatian';
      return 'Kritis';

    case 'tdsPpm':
      if (value <= 500) return 'Baik';
      if (value > 500 && value <= 800) return 'Perhatian';
      return 'Kritis';
  }
}

export function derivePondStatus(t: WaterTelemetry): PondStatus {
  // Parameter tanpa sensor (null/undefined) tidak ikut dinilai
  const keys: TelemetryMetricKey[] = ['ph', 'temperatureC', 'dissolvedOxygenMgL', 'turbidityNtu', 'tdsPpm'];
  const statuses = keys.flatMap((key) => {
    const value = t[key];
    return value === null || value === undefined ? [] : [evaluateMetric(key, value)];
  });

  if (statuses.includes('Kritis')) return 'Kritis';
  if (statuses.includes('Perhatian')) return 'Perhatian';
  return 'Baik';
}

export function countSafePonds(
  ponds: { telemetry: WaterTelemetry }[],
  key: TelemetryMetricKey
): number {
  return ponds.filter((p) => {
    const value = p.telemetry[key];
    return value !== null && value !== undefined && evaluateMetric(key, value) === 'Baik';
  }).length;
}
