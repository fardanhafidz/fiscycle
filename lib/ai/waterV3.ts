import type { NormalizedReading } from '@/lib/types/pools';

export type WaterParameter = 'ph' | 'temperature' | 'turbidity' | 'tds';
export type RiskHorizon = 30 | 60 | 120;
export type AnomalyStatus =
  | 'normal'
  | 'warning'
  | 'anomaly'
  | 'invalid_data'
  | 'insufficient_data';
export type AnomalySeverity = 'none' | 'review' | 'data_quality' | 'unavailable';
export type RiskLevel = 'low' | 'moderate' | 'high';
export type DataQualityStatus = 'VALID' | 'STALE' | 'INSUFFICIENT';
export type WaterAiEngine = 'LIVE_WATER_V3' | 'LOCAL_V3_ENGINE';

export const WATER_PARAMETERS: readonly WaterParameter[] = [
  'ph',
  'temperature',
  'turbidity',
  'tds',
] as const;

export const RISK_HORIZONS: readonly RiskHorizon[] = [30, 60, 120] as const;

export const PARAMETER_LABELS: Record<WaterParameter, string> = {
  ph: 'pH Air',
  temperature: 'Suhu Air',
  turbidity: 'Kekeruhan',
  tds: 'TDS',
};

export const PARAMETER_UNITS: Record<WaterParameter, string> = {
  ph: 'pH',
  temperature: '°C',
  turbidity: 'NTU',
  tds: 'ppm',
};

export interface WaterParameterThreshold {
  minimum: number | null;
  maximum: number | null;
  margin: number;
  unit: string;
}

export type WaterThresholdsMap = Record<WaterParameter, WaterParameterThreshold>;

export interface WaterThresholdInput {
  ph_min?: string | number | null;
  ph_max?: string | number | null;
  temp_min?: string | number | null;
  temp_max?: string | number | null;
  turbidity_max?: string | number | null;
  tds_max?: string | number | null;
}

export interface WaterAnomalyParameter {
  parameter: WaterParameter;
  label: string;
  unit: string;
  value: number | null;
  status: AnomalyStatus;
  dataQuality: 'VALID' | 'INVALID' | 'MISSING' | 'STALE';
  reasonCodes: string[];
  summary: string;
}

export interface WaterAnomalyReport {
  status: AnomalyStatus;
  severity: AnomalySeverity;
  dataQuality: DataQualityStatus;
  historyAvailable: number;
  latestTimestamp: string | null;
  isStale: boolean;
  isolationForestScore: number | null;
  method: string;
  parameters: Record<WaterParameter, WaterAnomalyParameter>;
  activeIssues: string[];
}

export interface WaterRiskTarget {
  parameter: WaterParameter | 'overall';
  horizonMinutes: RiskHorizon;
  riskScore: number | null;
  riskLevel: RiskLevel | null;
  riskProbability: null;
  scoreType: 'heuristic' | 'raw_classifier_score' | null;
  method: string | null;
  activeViolation: boolean | null;
  observedOutside: boolean;
  reasonCodes: string[];
  coverage: WaterParameter[];
  highestContributingParameter: WaterParameter | null;
  threshold: WaterParameterThreshold | null;
}

export interface WaterRiskReport {
  policyVersion: string;
  thresholds: WaterThresholdsMap;
  byParameter: Record<WaterParameter, Record<RiskHorizon, WaterRiskTarget>>;
  overallByHorizon: Record<RiskHorizon, WaterRiskTarget>;
}

export interface WaterForecastTarget {
  parameter: WaterParameter;
  horizonMinutes: RiskHorizon;
  unit: string;
  currentValue: number | null;
  predictedValue: number | null;
  expectedChange: number | null;
  method: string | null;
  forecastKind: string | null;
  readiness: string | null;
  status: 'available' | 'unavailable';
}

export interface WaterForecastReport {
  byParameter: Record<WaterParameter, Record<RiskHorizon, WaterForecastTarget>>;
}

export interface WaterAiRecommendation {
  title: string;
  action: string;
  severity: 'Kritis' | 'Perhatian' | 'Informasi';
}

export interface WaterAiAnalysisResult {
  engine: WaterAiEngine;
  releaseVersion: string;
  observedAt: string | null;
  warnings: string[];
  anomaly: WaterAnomalyReport;
  forecast: WaterForecastReport;
  risk: WaterRiskReport;
}

export interface SanitizedReading {
  timestamp: string;
  tsMs: number;
  ph: number | null;
  temperature: number | null;
  turbidity: number | null;
  tds: number | null;
}

const DEFAULT_THRESHOLDS: WaterThresholdsMap = {
  ph: { minimum: 6.5, maximum: 8.0, margin: 0.45, unit: 'pH' },
  temperature: { minimum: 25, maximum: 30, margin: 2, unit: '°C' },
  turbidity: { minimum: null, maximum: 88.8, margin: 25, unit: 'NTU' },
  tds: { minimum: null, maximum: 506, margin: 75, unit: 'ppm' },
};

const POLICY_SCORE = {
  moderate: 40,
  high: 70,
  crossingFloor: 70,
  observedExcursionFloor: 85,
  confirmReadings: 3,
  trendWindowMinutes: 30,
  trendDisplacementMarginMultiple: 2,
  gapSeconds: 600,
  staleSeconds: 600,
  flatlineMinutes: 60,
  flatlineMinPoints: 5,
  robustZLimit: 6,
  weights: { current: 0.2, forecast: 0.55, trend: 0.2, volatility: 0.05 },
} as const;

const PHYSICAL_SPIKE_THRESHOLDS: Record<WaterParameter, number> = {
  ph: 0.8,
  temperature: 2.5,
  turbidity: 35,
  tds: 120,
};

const MIN_ROBUST_DELTA: Record<WaterParameter, number> = {
  ph: 0.25,
  temperature: 0.8,
  turbidity: 10,
  tds: 35,
};

function toFiniteNumber(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundScore(score: number): number {
  return Math.round(clamp(score, 0, 100) * 100) / 100;
}

function riskCategory(score: number | null): RiskLevel | null {
  if (score === null || !Number.isFinite(score)) return null;
  if (score >= POLICY_SCORE.high) return 'high';
  if (score >= POLICY_SCORE.moderate) return 'moderate';
  return 'low';
}

function closeness(distance: number, margin: number): number {
  return clamp(1 - distance / margin, 0, 1);
}

function quantile(values: number[], q: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1] ?? sorted[base];
  return sorted[base] + rest * (next - sorted[base]);
}

function median(values: number[]): number {
  return quantile(values, 0.5);
}

export function resolveWaterThresholds(input?: WaterThresholdInput | null): WaterThresholdsMap {
  const phMin = toFiniteNumber(input?.ph_min);
  const phMax = toFiniteNumber(input?.ph_max);
  const tempMin = toFiniteNumber(input?.temp_min);
  const tempMax = toFiniteNumber(input?.temp_max);
  const turbMax = toFiniteNumber(input?.turbidity_max);
  const tdsMax = toFiniteNumber(input?.tds_max);

  const phValid =
    phMin !== null && phMax !== null ? phMin < phMax : true;
  const tempValid =
    tempMin !== null && tempMax !== null ? tempMin < tempMax : true;

  return {
    ph: {
      minimum: phValid && phMin !== null ? phMin : DEFAULT_THRESHOLDS.ph.minimum,
      maximum: phValid && phMax !== null ? phMax : DEFAULT_THRESHOLDS.ph.maximum,
      margin: DEFAULT_THRESHOLDS.ph.margin,
      unit: 'pH',
    },
    temperature: {
      minimum: tempValid && tempMin !== null ? tempMin : DEFAULT_THRESHOLDS.temperature.minimum,
      maximum: tempValid && tempMax !== null ? tempMax : DEFAULT_THRESHOLDS.temperature.maximum,
      margin: DEFAULT_THRESHOLDS.temperature.margin,
      unit: '°C',
    },
    turbidity: {
      minimum: null,
      maximum: turbMax !== null && turbMax > 0 ? turbMax : DEFAULT_THRESHOLDS.turbidity.maximum,
      margin: DEFAULT_THRESHOLDS.turbidity.margin,
      unit: 'NTU',
    },
    tds: {
      minimum: null,
      maximum: tdsMax !== null && tdsMax > 0 ? tdsMax : DEFAULT_THRESHOLDS.tds.maximum,
      margin: DEFAULT_THRESHOLDS.tds.margin,
      unit: 'ppm',
    },
  };
}

export function isValidReadingValue(param: WaterParameter, value: number | null): boolean {
  if (value === null || !Number.isFinite(value)) return false;
  switch (param) {
    case 'ph':
      return value >= 0 && value <= 14;
    case 'temperature':
      return value !== -127 && value > 0 && value <= 60;
    case 'turbidity':
      return value >= 0 && value <= 5000;
    case 'tds':
      return value >= 0 && value <= 20000;
  }
}

export function sanitizeReadings(
  readings: NormalizedReading[],
  nowMs = Date.now()
): SanitizedReading[] {
  const byIso = new Map<string, SanitizedReading>();
  for (const row of readings) {
    if (!row?.timestamp) continue;
    const parsed = Date.parse(row.timestamp);
    if (!Number.isFinite(parsed)) continue;
    if (parsed > nowMs + 60_000) continue;
    const tsMs = parsed > nowMs ? nowMs : parsed;
    const iso = new Date(tsMs).toISOString();
    byIso.set(iso, {
      timestamp: iso,
      tsMs,
      ph: toFiniteNumber(row.ph),
      temperature: toFiniteNumber(row.temperature),
      turbidity: toFiniteNumber(row.turbidity),
      tds: toFiniteNumber(row.tds),
    });
  }
  return Array.from(byIso.values()).sort((a, b) => a.tsMs - b.tsMs);
}

export function buildWaterV3Payload(
  readings: NormalizedReading[],
  poolId: string,
  mode: 'shadow' | 'historical_replay' = 'shadow',
  nowMs = Date.now()
) {
  const cleaned = sanitizeReadings(readings, nowMs).slice(-3000);
  const mapped = cleaned.map((r) => ({
    created_at: r.timestamp,
    ph: r.ph,
    temperature: r.temperature,
    turbidity: r.turbidity,
    tds: r.tds,
  }));

  if (mode === 'historical_replay') {
    const asOf =
      mapped.length > 0
        ? mapped[mapped.length - 1].created_at
        : new Date(nowMs).toISOString();
    return {
      pool_id: poolId,
      mode,
      as_of: asOf,
      readings: mapped,
    };
  }

  return {
    pool_id: poolId,
    mode,
    readings: mapped,
  };
}

function getLatestSegment(readings: SanitizedReading[]): SanitizedReading[] {
  if (readings.length <= 1) return readings;
  const maxGapMs = POLICY_SCORE.gapSeconds * 1000;
  let startIdx = 0;
  for (let i = readings.length - 1; i > 0; i--) {
    if (readings[i].tsMs - readings[i - 1].tsMs > maxGapMs) {
      startIdx = i;
      break;
    }
  }
  return readings.slice(startIdx);
}

function getBounds(threshold: WaterParameterThreshold): Array<{
  side: 'lower' | 'upper';
  limit: number;
  direction: -1 | 1;
}> {
  const list: Array<{ side: 'lower' | 'upper'; limit: number; direction: -1 | 1 }> = [];
  if (threshold.minimum !== null) {
    list.push({ side: 'lower', limit: threshold.minimum, direction: -1 });
  }
  if (threshold.maximum !== null) {
    list.push({ side: 'upper', limit: threshold.maximum, direction: 1 });
  }
  return list;
}

function isOutsideBound(value: number, side: 'lower' | 'upper', limit: number): boolean {
  return side === 'lower' ? value < limit : value > limit;
}

function isOutsideThreshold(value: number, threshold: WaterParameterThreshold): boolean {
  return (
    (threshold.minimum !== null && value < threshold.minimum) ||
    (threshold.maximum !== null && value > threshold.maximum)
  );
}

function formatThresholdText(param: WaterParameter, threshold: WaterParameterThreshold): string {
  const unit = threshold.unit;
  if (threshold.minimum !== null && threshold.maximum !== null) {
    return `${threshold.minimum}–${threshold.maximum} ${unit}`;
  }
  if (threshold.maximum !== null) {
    return `≤ ${threshold.maximum} ${unit}`;
  }
  if (threshold.minimum !== null) {
    return `≥ ${threshold.minimum} ${unit}`;
  }
  return PARAMETER_LABELS[param];
}

function formatParamValue(param: WaterParameter, value: number | null): string {
  if (value === null) return '—';
  switch (param) {
    case 'ph':
      return value.toFixed(2);
    case 'temperature':
      return `${value.toFixed(1)} °C`;
    case 'turbidity':
      return `${value.toFixed(1)} NTU`;
    case 'tds':
      return `${Math.round(value)} ppm`;
  }
}

function summarizeAnomalyParameter(
  param: WaterParameter,
  status: AnomalyStatus,
  value: number | null,
  reasonCodes: string[],
  threshold: WaterParameterThreshold
): string {
  const valStr = formatParamValue(param, value);
  if (status === 'insufficient_data') return 'Data sensor belum tersedia';
  if (status === 'invalid_data') return `Nilai tidak valid (${valStr})`;
  if (reasonCodes.includes('sudden_increase')) return `Lonjakan mendadak (${valStr})`;
  if (reasonCodes.includes('sudden_decrease')) return `Penurunan mendadak (${valStr})`;
  if (reasonCodes.includes('confirmed_active_excursion')) {
    return `Melampaui ambang terkonfirmasi (${valStr}; batas ${formatThresholdText(param, threshold)})`;
  }
  if (reasonCodes.includes('outside_research_threshold')) {
    return `Di luar batas (${valStr}; target ${formatThresholdText(param, threshold)})`;
  }
  if (reasonCodes.includes('potentially_stuck')) {
    return `Nilai stagnan ≥60 menit (${valStr})`;
  }
  return `Stabil (${valStr})`;
}

interface ValidPoint {
  tsMs: number;
  value: number;
}

function computeTrendAndVolatility(points: ValidPoint[]): {
  slopePerMin: number | null;
  volatility: number | null;
} {
  if (points.length < 3) return { slopePerMin: null, volatility: null };
  const latestTs = points[points.length - 1].tsMs;
  const cutoff = latestTs - POLICY_SCORE.trendWindowMinutes * 60_000;
  const window = points.filter((p) => p.tsMs >= cutoff);
  if (window.length < 3) return { slopePerMin: null, volatility: null };

  const values = window.map((p) => p.value);
  const volatility = quantile(values, 0.9) - quantile(values, 0.1);
  const durationMin = (window[window.length - 1].tsMs - window[0].tsMs) / 60_000;
  if (durationMin < 4) {
    return { slopePerMin: null, volatility };
  }

  const t0 = window[0].tsMs;
  const times = window.map((p) => (p.tsMs - t0) / 60_000);
  const meanT = times.reduce((a, b) => a + b, 0) / times.length;
  const meanY = values.reduce((a, b) => a + b, 0) / values.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < times.length; i++) {
    const dt = times[i] - meanT;
    num += dt * (values[i] - meanY);
    den += dt * dt;
  }
  const slopePerMin = den > 0 ? num / den : 0;
  return { slopePerMin, volatility };
}

function roundParamReading(param: WaterParameter, value: number): number {
  if (param === 'tds') return Math.round(value);
  return Math.round(value * 100) / 100;
}

function computeParameterForecastTargets(
  param: WaterParameter,
  threshold: WaterParameterThreshold,
  validPoints: ValidPoint[],
  latestStatus: AnomalyStatus
): Record<RiskHorizon, WaterForecastTarget> {
  const emptyForecast = (horizonMinutes: RiskHorizon): WaterForecastTarget => ({
    parameter: param,
    horizonMinutes,
    unit: threshold.unit,
    currentValue: null,
    predictedValue: null,
    expectedChange: null,
    method: null,
    forecastKind: null,
    readiness: 'unavailable',
    status: 'unavailable',
  });

  if (
    validPoints.length === 0 ||
    latestStatus === 'insufficient_data' ||
    latestStatus === 'invalid_data'
  ) {
    return {
      30: emptyForecast(30),
      60: emptyForecast(60),
      120: emptyForecast(120),
    };
  }

  const currentVal = validPoints[validPoints.length - 1].value;
  const { slopePerMin } = computeTrendAndVolatility(validPoints);
  const out = {} as Record<RiskHorizon, WaterForecastTarget>;

  for (const h of RISK_HORIZONS) {
    const rawPredicted =
      slopePerMin !== null
        ? currentVal + clamp(slopePerMin * h, -2 * threshold.margin, 2 * threshold.margin) * 0.5
        : currentVal;
    const boundedPredicted =
      param === 'ph'
        ? clamp(rawPredicted, 0, 14)
        : param === 'temperature'
        ? clamp(rawPredicted, 0, 60)
        : Math.max(0, rawPredicted);
    const predictedValue = roundParamReading(param, boundedPredicted);
    const expectedChange = roundParamReading(param, predictedValue - currentVal);

    out[h] = {
      parameter: param,
      horizonMinutes: h,
      unit: threshold.unit,
      currentValue: roundParamReading(param, currentVal),
      predictedValue,
      expectedChange,
      method: slopePerMin !== null ? 'local_trend_dampened' : 'persistence',
      forecastKind: 'selected_statistical',
      readiness: 'baseline_only',
      status: 'available',
    };
  }

  return out;
}

function computeParameterRiskTargets(
  param: WaterParameter,
  threshold: WaterParameterThreshold,
  validPoints: ValidPoint[],
  latestStatus: AnomalyStatus,
  isStale: boolean
): Record<RiskHorizon, WaterRiskTarget> {
  const emptyTarget = (horizonMinutes: RiskHorizon, reason: string): WaterRiskTarget => ({
    parameter: param,
    horizonMinutes,
    riskScore: null,
    riskLevel: null,
    riskProbability: null,
    scoreType: null,
    method: null,
    activeViolation: null,
    observedOutside: false,
    reasonCodes: [reason],
    coverage: [],
    highestContributingParameter: null,
    threshold,
  });

  if (
    validPoints.length === 0 ||
    latestStatus === 'insufficient_data' ||
    latestStatus === 'invalid_data'
  ) {
    return {
      30: emptyTarget(30, 'INVALID_OR_MISSING_MEASUREMENT'),
      60: emptyTarget(60, 'INVALID_OR_MISSING_MEASUREMENT'),
      120: emptyTarget(120, 'INVALID_OR_MISSING_MEASUREMENT'),
    };
  }

  const currentVal = validPoints[validPoints.length - 1].value;
  const { slopePerMin, volatility } = computeTrendAndVolatility(validPoints);
  const boundsList = getBounds(threshold);
  const w = POLICY_SCORE.weights;
  const margin = threshold.margin;
  const out = {} as Record<RiskHorizon, WaterRiskTarget>;
  let prevScore = -1;

  for (const h of RISK_HORIZONS) {
    let peak: {
      score: number;
      method: string;
      reasonCodes: string[];
      activeViolation: boolean;
      observedOutside: boolean;
    } | null = null;

    for (const { side, limit, direction } of boundsList) {
      const curDist = direction * (limit - currentVal);
      const currentRisk = closeness(curDist, margin);
      const projectedHorizons = RISK_HORIZONS.filter((x) => x <= h);
      const projectedDistances = projectedHorizons.map((hx) => {
        const projected =
          slopePerMin !== null
            ? currentVal + clamp(slopePerMin * hx, -2 * margin, 2 * margin) * 0.5
            : currentVal;
        return direction * (limit - projected);
      });
      const crossing = projectedDistances.some((d) => d < 0);
      const forecastRisk = Math.max(
        currentRisk,
        ...projectedDistances.map((d) => closeness(d, margin))
      );
      const towards = slopePerMin !== null ? Math.max(0, direction * slopePerMin) : 0;
      const drift = Math.min(
        h * towards,
        POLICY_SCORE.trendDisplacementMarginMultiple * margin
      );
      const trendRisk = closeness(curDist - drift, margin);
      const variability =
        Math.min((volatility ?? 0) / margin, 1) * Math.max(currentRisk, forecastRisk);

      let score =
        100 *
        (w.current * currentRisk +
          w.forecast * forecastRisk +
          w.trend * trendRisk +
          w.volatility * variability);

      if (crossing || curDist - drift < 0) {
        score = Math.max(score, POLICY_SCORE.crossingFloor);
      }

      const observedOutside = curDist < 0;
      const tail = validPoints.slice(-POLICY_SCORE.confirmReadings);
      const activeViolation =
        observedOutside &&
        tail.length === POLICY_SCORE.confirmReadings &&
        tail.every((pt) => isOutsideBound(pt.value, side, limit));

      if (observedOutside) {
        score = Math.max(score, POLICY_SCORE.observedExcursionFloor);
      }

      const reasons: string[] = ['RESEARCH_EXCURSION_INDICATOR'];
      if (isStale) reasons.push('STALE_TELEMETRY_EVALUATED_ON_LATEST');
      if (observedOutside) {
        reasons.push(
          activeViolation
            ? 'ACTIVE_RESEARCH_EXCURSION'
            : 'CURRENT_OUTSIDE_AWAITING_CONFIRMATION'
        );
      }
      if (crossing) {
        reasons.push('FORECAST_CROSSES_RESEARCH_THRESHOLD');
      } else if (forecastRisk >= 0.5) {
        reasons.push('FORECAST_APPROACHES_RESEARCH_THRESHOLD');
      }
      if (towards > 0 && curDist > 0 && curDist / towards <= h) {
        reasons.push('LOCAL_TREND_CROSSING_ESTIMATE');
      }
      if (slopePerMin === null) {
        reasons.push('SHORT_HISTORY_PROXIMITY_AND_PERSISTENCE');
      }
      if (volatility !== null && volatility >= margin) {
        reasons.push('RECENT_VARIABILITY');
      }

      const method =
        slopePerMin !== null
          ? 'forecast_trend_proximity'
          : 'forecast_and_threshold_proximity';
      const rounded = roundScore(score);

      if (peak === null || rounded > peak.score) {
        peak = {
          score: rounded,
          method,
          reasonCodes: reasons,
          activeViolation,
          observedOutside,
        };
      }
    }

    let finalScore = peak ? peak.score : 0;
    const finalReasons = peak ? [...peak.reasonCodes] : ['RESEARCH_EXCURSION_INDICATOR'];
    if (prevScore > finalScore) {
      finalScore = prevScore;
      finalReasons.push('CUMULATIVE_HEURISTIC_FLOOR');
    }
    prevScore = finalScore;

    out[h] = {
      parameter: param,
      horizonMinutes: h,
      riskScore: finalScore,
      riskLevel: riskCategory(finalScore),
      riskProbability: null,
      scoreType: 'heuristic',
      method: peak?.method ?? 'threshold_proximity',
      activeViolation: peak?.activeViolation ?? false,
      observedOutside: peak?.observedOutside ?? false,
      reasonCodes: finalReasons,
      coverage: [param],
      highestContributingParameter: param,
      threshold,
    };
  }

  return out;
}

export function computeLocalWaterV3(
  readings: NormalizedReading[],
  poolThresholds?: WaterThresholdInput | null,
  nowMs = Date.now()
): WaterAiAnalysisResult {
  const thresholds = resolveWaterThresholds(poolThresholds);
  const cleaned = sanitizeReadings(readings, nowMs);
  const segment = getLatestSegment(cleaned);
  const latestRow = segment[segment.length - 1] ?? null;

  const isStale =
    latestRow !== null && nowMs - latestRow.tsMs > POLICY_SCORE.staleSeconds * 1000;
  const dataQuality: DataQualityStatus =
    latestRow === null ? 'INSUFFICIENT' : isStale ? 'STALE' : 'VALID';

  const warnings: string[] = [];
  if (isStale) {
    warnings.push('STALE_TELEMETRY_EVALUATED_ON_LATEST');
  }

  const parameters = {} as Record<WaterParameter, WaterAnomalyParameter>;
  const validSeriesByParam = {} as Record<WaterParameter, ValidPoint[]>;
  const activeIssues: string[] = [];

  for (const param of WATER_PARAMETERS) {
    const threshold = thresholds[param];
    const latestValue = latestRow ? latestRow[param] : null;
    const validPoints: ValidPoint[] = [];

    for (const row of segment) {
      const val = row[param];
      if (isValidReadingValue(param, val)) {
        validPoints.push({ tsMs: row.tsMs, value: val as number });
      }
    }
    validSeriesByParam[param] = validPoints;

    if (latestRow === null || latestValue === null) {
      parameters[param] = {
        parameter: param,
        label: PARAMETER_LABELS[param],
        unit: threshold.unit,
        value: null,
        status: 'insufficient_data',
        dataQuality: 'MISSING',
        reasonCodes: ['MISSING_MEASUREMENT'],
        summary: summarizeAnomalyParameter(param, 'insufficient_data', null, [], threshold),
      };
      continue;
    }

    if (!isValidReadingValue(param, latestValue)) {
      parameters[param] = {
        parameter: param,
        label: PARAMETER_LABELS[param],
        unit: threshold.unit,
        value: latestValue,
        status: 'invalid_data',
        dataQuality: isStale ? 'STALE' : 'INVALID',
        reasonCodes: ['INVALID_SENSOR_RANGE'],
        summary: summarizeAnomalyParameter(param, 'invalid_data', latestValue, [], threshold),
      };
      activeIssues.push(`${PARAMETER_LABELS[param]} tidak valid`);
      continue;
    }

    const reasonCodes: string[] = [];

    // 1. Sudden jump detection on consecutive valid readings in the latest segment
    if (validPoints.length >= 2) {
      const deltas: number[] = [];
      for (let i = 1; i < validPoints.length; i++) {
        deltas.push(validPoints[i].value - validPoints[i - 1].value);
      }
      const lastDelta = deltas[deltas.length - 1];
      let isSudden = Math.abs(lastDelta) >= PHYSICAL_SPIKE_THRESHOLDS[param];

      if (!isSudden && deltas.length >= 6) {
        const prior = deltas.slice(0, -1);
        const med = median(prior);
        const absDevs = prior.map((d) => Math.abs(d - med));
        const mad = median(absDevs);
        const scale = 1.4826 * mad;
        if (
          scale > 0 &&
          Math.abs(lastDelta) >= MIN_ROBUST_DELTA[param] &&
          Math.abs(lastDelta - med) / scale >= POLICY_SCORE.robustZLimit
        ) {
          isSudden = true;
        }
      }

      if (isSudden) {
        reasonCodes.push(lastDelta > 0 ? 'sudden_increase' : 'sudden_decrease');
      }
    }

    // 2. Flatline / stuck sensor detection (>= 5 identical readings over >= 60 minutes)
    if (validPoints.length >= POLICY_SCORE.flatlineMinPoints) {
      let streakStartIdx = validPoints.length - 1;
      while (
        streakStartIdx > 0 &&
        validPoints[streakStartIdx - 1].value === latestValue
      ) {
        streakStartIdx -= 1;
      }
      const streakCount = validPoints.length - streakStartIdx;
      const streakMinutes =
        (validPoints[validPoints.length - 1].tsMs - validPoints[streakStartIdx].tsMs) /
        60_000;
      if (
        streakCount >= POLICY_SCORE.flatlineMinPoints &&
        streakMinutes >= POLICY_SCORE.flatlineMinutes
      ) {
        reasonCodes.push('potentially_stuck');
      }
    }

    // 3. Threshold excursion & 3-reading active confirmation
    if (isOutsideThreshold(latestValue, threshold)) {
      reasonCodes.push('outside_research_threshold');
      const tail = validPoints.slice(-POLICY_SCORE.confirmReadings);
      if (
        tail.length === POLICY_SCORE.confirmReadings &&
        tail.every((pt) => isOutsideThreshold(pt.value, threshold))
      ) {
        reasonCodes.push('confirmed_active_excursion');
      }
    }

    let status: AnomalyStatus = 'normal';
    if (
      reasonCodes.includes('sudden_increase') ||
      reasonCodes.includes('sudden_decrease') ||
      reasonCodes.includes('confirmed_active_excursion')
    ) {
      status = 'anomaly';
    } else if (
      reasonCodes.includes('potentially_stuck') ||
      reasonCodes.includes('outside_research_threshold')
    ) {
      status = 'warning';
    }

    const summary = summarizeAnomalyParameter(
      param,
      status,
      latestValue,
      reasonCodes,
      threshold
    );

    if (status === 'anomaly' || status === 'warning') {
      activeIssues.push(`${PARAMETER_LABELS[param]}: ${summary}`);
    }

    parameters[param] = {
      parameter: param,
      label: PARAMETER_LABELS[param],
      unit: threshold.unit,
      value: latestValue,
      status,
      dataQuality: isStale ? 'STALE' : 'VALID',
      reasonCodes,
      summary,
    };
  }

  const statuses = new Set(WATER_PARAMETERS.map((p) => parameters[p].status));
  const overallAnomalyStatus: AnomalyStatus =
    latestRow === null
      ? 'insufficient_data'
      : statuses.has('invalid_data')
      ? 'invalid_data'
      : statuses.has('anomaly')
      ? 'anomaly'
      : statuses.has('warning')
      ? 'warning'
      : statuses.has('insufficient_data')
      ? 'insufficient_data'
      : 'normal';

  const severityMap: Record<AnomalyStatus, AnomalySeverity> = {
    invalid_data: 'data_quality',
    anomaly: 'review',
    warning: 'review',
    normal: 'none',
    insufficient_data: 'unavailable',
  };

  const byParameter = {} as Record<
    WaterParameter,
    Record<RiskHorizon, WaterRiskTarget>
  >;
  const forecastByParameter = {} as Record<
    WaterParameter,
    Record<RiskHorizon, WaterForecastTarget>
  >;
  for (const param of WATER_PARAMETERS) {
    forecastByParameter[param] = computeParameterForecastTargets(
      param,
      thresholds[param],
      validSeriesByParam[param],
      parameters[param].status
    );
    byParameter[param] = computeParameterRiskTargets(
      param,
      thresholds[param],
      validSeriesByParam[param],
      parameters[param].status,
      isStale
    );
  }

  const overallByHorizon = {} as Record<RiskHorizon, WaterRiskTarget>;
  for (const h of RISK_HORIZONS) {
    const covered = WATER_PARAMETERS.filter(
      (p) => byParameter[p][h].riskScore !== null
    );
    if (covered.length === 0) {
      overallByHorizon[h] = {
        parameter: 'overall',
        horizonMinutes: h,
        riskScore: null,
        riskLevel: null,
        riskProbability: null,
        scoreType: null,
        method: null,
        activeViolation: null,
        observedOutside: false,
        reasonCodes: ['NO_VALID_COVERED_PARAMETERS'],
        coverage: [],
        highestContributingParameter: null,
        threshold: null,
      };
      continue;
    }

    let winner: WaterParameter = covered[0];
    for (const p of covered) {
      if ((byParameter[p][h].riskScore ?? -1) > (byParameter[winner][h].riskScore ?? -1)) {
        winner = p;
      }
    }

    const peakScore = byParameter[winner][h].riskScore;
    const anyActive = covered.some((p) => byParameter[p][h].activeViolation === true);
    const anyOutside = covered.some((p) => byParameter[p][h].observedOutside);
    const reasons = ['MAXIMUM_OF_COVERED_PARAMETER_INDICATORS'];
    if (covered.length < WATER_PARAMETERS.length) {
      reasons.push('PARTIAL_COVERAGE');
    }
    if (isStale) {
      reasons.push('STALE_TELEMETRY_EVALUATED_ON_LATEST');
    }

    overallByHorizon[h] = {
      parameter: 'overall',
      horizonMinutes: h,
      riskScore: peakScore,
      riskLevel: riskCategory(peakScore),
      riskProbability: null,
      scoreType: 'heuristic',
      method: 'max_parameter_heuristic',
      activeViolation: anyActive,
      observedOutside: anyOutside,
      reasonCodes: reasons,
      coverage: covered,
      highestContributingParameter: winner,
      threshold: null,
    };
  }

  return {
    engine: 'LOCAL_V3_ENGINE',
    releaseVersion: '3.0.0-final',
    observedAt: latestRow ? latestRow.timestamp : null,
    warnings,
    anomaly: {
      status: overallAnomalyStatus,
      severity: severityMap[overallAnomalyStatus],
      dataQuality,
      historyAvailable: cleaned.length,
      latestTimestamp: latestRow ? latestRow.timestamp : null,
      isStale,
      isolationForestScore: null,
      method: 'rules_contextual_local_v3',
      parameters,
      activeIssues,
    },
    forecast: {
      byParameter: forecastByParameter,
    },
    risk: {
      policyVersion: 'fiscycle-local-v3-policy',
      thresholds,
      byParameter,
      overallByHorizon,
    },
  };
}

type JsonObj = Record<string, unknown>;

function asObject(v: unknown): JsonObj | null {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as JsonObj)
    : null;
}

function asStringArray(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

function normalizeAnomalyStatus(v: unknown): AnomalyStatus {
  if (
    v === 'normal' ||
    v === 'warning' ||
    v === 'anomaly' ||
    v === 'invalid_data' ||
    v === 'insufficient_data'
  ) {
    return v;
  }
  return 'insufficient_data';
}

export function parseUpstreamWaterV3Response(
  raw: unknown,
  thresholds: WaterThresholdsMap,
  latestReading: NormalizedReading | null
): WaterAiAnalysisResult | null {
  const root = asObject(raw);
  if (!root) return null;

  const anomalyObj = asObject(root.anomaly);
  const anomalyParamsObj = asObject(anomalyObj?.parameters);
  const riskObj = asObject(root.risk);
  const riskOverallObj = asObject(riskObj?.overall);
  if (!anomalyObj || !anomalyParamsObj || !riskObj || !riskOverallObj) {
    return null;
  }

  // If upstream nulled all overall risk scores (e.g. pond not in final_policy.json or stale),
  // fall back to local V3 engine so the UI still receives valid indicators.
  const hasAnyOverallRisk = RISK_HORIZONS.some((h) => {
    const entry = asObject(riskOverallObj[String(h)]);
    return toFiniteNumber(entry?.risk_score as number | null) !== null;
  });
  if (!hasAnyOverallRisk) {
    return null;
  }

  const dqRaw = root.data_quality;
  const dqObj = asObject(dqRaw);
  const dqStatusRaw = dqObj ? dqObj.status : dqRaw;
  const dataQuality: DataQualityStatus =
    dqStatusRaw === 'STALE'
      ? 'STALE'
      : dqStatusRaw === 'VALID'
      ? 'VALID'
      : 'INSUFFICIENT';
  const isStale = dataQuality === 'STALE';

  const latestValues: Record<WaterParameter, number | null> = {
    ph: toFiniteNumber(latestReading?.ph),
    temperature: toFiniteNumber(latestReading?.temperature),
    turbidity: toFiniteNumber(latestReading?.turbidity),
    tds: toFiniteNumber(latestReading?.tds),
  };

  const parameters = {} as Record<WaterParameter, WaterAnomalyParameter>;
  const activeIssues: string[] = [];

  for (const param of WATER_PARAMETERS) {
    const entry = asObject(anomalyParamsObj[param]);
    const status = normalizeAnomalyStatus(entry?.status);
    const reasonCodes = asStringArray(entry?.reason_codes);
    const dqParam = entry?.data_quality;
    const paramDataQuality =
      dqParam === 'VALID' || dqParam === 'INVALID' || dqParam === 'MISSING' || dqParam === 'STALE'
        ? dqParam
        : status === 'insufficient_data'
        ? 'MISSING'
        : 'VALID';
    const val = latestValues[param];
    const summary = summarizeAnomalyParameter(
      param,
      status,
      val,
      reasonCodes,
      thresholds[param]
    );

    if (status === 'anomaly' || status === 'warning' || status === 'invalid_data') {
      activeIssues.push(`${PARAMETER_LABELS[param]}: ${summary}`);
    }

    parameters[param] = {
      parameter: param,
      label: PARAMETER_LABELS[param],
      unit: thresholds[param].unit,
      value: val,
      status,
      dataQuality: paramDataQuality,
      reasonCodes,
      summary,
    };
  }

  const parseRiskTarget = (
    entry: JsonObj | null,
    parameter: WaterParameter | 'overall',
    horizonMinutes: RiskHorizon,
    fallbackThreshold: WaterParameterThreshold | null
  ): WaterRiskTarget => {
    const riskScore = toFiniteNumber(entry?.risk_score as number | null);
    const levelRaw = entry?.risk_level;
    const riskLevel: RiskLevel | null =
      levelRaw === 'low' || levelRaw === 'moderate' || levelRaw === 'high'
        ? levelRaw
        : riskCategory(riskScore);
    const scoreType =
      entry?.score_type === 'heuristic' || entry?.score_type === 'raw_classifier_score'
        ? entry.score_type
        : riskScore !== null
        ? 'heuristic'
        : null;
    const coverage = asStringArray(entry?.coverage).filter((p): p is WaterParameter =>
      WATER_PARAMETERS.includes(p as WaterParameter)
    );
    const highestRaw = entry?.highest_contributing_parameter;
    const highestContributingParameter =
      typeof highestRaw === 'string' &&
      WATER_PARAMETERS.includes(highestRaw as WaterParameter)
        ? (highestRaw as WaterParameter)
        : null;
    const heuristicInd = asObject(entry?.heuristic_indicator);

    return {
      parameter,
      horizonMinutes,
      riskScore,
      riskLevel,
      riskProbability: null,
      scoreType,
      method: typeof entry?.method === 'string' ? entry.method : null,
      activeViolation:
        typeof entry?.active_violation === 'boolean' ? entry.active_violation : null,
      observedOutside: Boolean(
        heuristicInd?.observed_outside ?? entry?.research_current_outside ?? false
      ),
      reasonCodes: asStringArray(entry?.reason_codes),
      coverage,
      highestContributingParameter,
      threshold: fallbackThreshold,
    };
  };

  const forecastObj = asObject(root.forecast);
  const parseForecastTarget = (
    entry: JsonObj | null,
    parameter: WaterParameter,
    horizonMinutes: RiskHorizon,
    unit: string,
    fallbackCurrent: number | null
  ): WaterForecastTarget => {
    const currentValue =
      toFiniteNumber(entry?.current_value as number | null) ?? fallbackCurrent;
    const rawPredicted = toFiniteNumber(entry?.predicted_value as number | null);
    const predictedValue =
      rawPredicted !== null ? roundParamReading(parameter, rawPredicted) : null;
    const rawChange = toFiniteNumber(entry?.expected_change as number | null);
    const expectedChange =
      rawChange !== null
        ? roundParamReading(parameter, rawChange)
        : predictedValue !== null && currentValue !== null
        ? roundParamReading(parameter, predictedValue - currentValue)
        : null;

    return {
      parameter,
      horizonMinutes,
      unit,
      currentValue,
      predictedValue,
      expectedChange,
      method: typeof entry?.method === 'string' ? entry.method : null,
      forecastKind: typeof entry?.forecast_kind === 'string' ? entry.forecast_kind : null,
      readiness: typeof entry?.readiness === 'string' ? entry.readiness : null,
      status: predictedValue !== null ? 'available' : 'unavailable',
    };
  };

  const forecastByParameter = {} as Record<
    WaterParameter,
    Record<RiskHorizon, WaterForecastTarget>
  >;
  for (const param of WATER_PARAMETERS) {
    const group = asObject(forecastObj?.[param]);
    const unit = thresholds[param].unit;
    const currentVal = latestValues[param];
    forecastByParameter[param] = {
      30: parseForecastTarget(asObject(group?.['30']), param, 30, unit, currentVal),
      60: parseForecastTarget(asObject(group?.['60']), param, 60, unit, currentVal),
      120: parseForecastTarget(asObject(group?.['120']), param, 120, unit, currentVal),
    };
  }

  const byParameter = {} as Record<
    WaterParameter,
    Record<RiskHorizon, WaterRiskTarget>
  >;
  for (const param of WATER_PARAMETERS) {
    const group = asObject(riskObj[param]);
    byParameter[param] = {
      30: parseRiskTarget(asObject(group?.['30']), param, 30, thresholds[param]),
      60: parseRiskTarget(asObject(group?.['60']), param, 60, thresholds[param]),
      120: parseRiskTarget(asObject(group?.['120']), param, 120, thresholds[param]),
    };
  }

  const overallByHorizon: Record<RiskHorizon, WaterRiskTarget> = {
    30: parseRiskTarget(asObject(riskOverallObj['30']), 'overall', 30, null),
    60: parseRiskTarget(asObject(riskOverallObj['60']), 'overall', 60, null),
    120: parseRiskTarget(asObject(riskOverallObj['120']), 'overall', 120, null),
  };

  const overallStatus = normalizeAnomalyStatus(anomalyObj.status);
  const sevRaw = anomalyObj.severity;
  const severity: AnomalySeverity =
    sevRaw === 'none' ||
    sevRaw === 'review' ||
    sevRaw === 'data_quality' ||
    sevRaw === 'unavailable'
      ? sevRaw
      : 'review';

  const observedAt =
    typeof root.observed_at === 'string'
      ? root.observed_at
      : latestReading?.timestamp ?? null;

  const firstOverallEntry = asObject(riskOverallObj['30']);
  const policyVersion =
    typeof firstOverallEntry?.threshold_policy_version === 'string'
      ? firstOverallEntry.threshold_policy_version
      : 'water-v3-upstream';

  return {
    engine: 'LIVE_WATER_V3',
    releaseVersion:
      typeof root.release_version === 'string' ? root.release_version : '3.0.0-final',
    observedAt,
    warnings: asStringArray(root.warnings),
    anomaly: {
      status: overallStatus,
      severity,
      dataQuality,
      historyAvailable: toFiniteNumber(root.history_available as number | null) ?? 0,
      latestTimestamp: observedAt,
      isStale,
      isolationForestScore: toFiniteNumber(anomalyObj.score as number | null),
      method:
        typeof anomalyObj.method === 'string'
          ? anomalyObj.method
          : 'rules_contextual_isolation_forest',
      parameters,
      activeIssues,
    },
    forecast: {
      byParameter: forecastByParameter,
    },
    risk: {
      policyVersion,
      thresholds,
      byParameter,
      overallByHorizon,
    },
  };
}

export function buildWaterAiRecommendations(
  result: WaterAiAnalysisResult,
  pondName: string
): WaterAiRecommendation[] {
  const recs: WaterAiRecommendation[] = [];
  const overall120 = result.risk.overallByHorizon[120];
  const overall30 = result.risk.overallByHorizon[30];
  const topParam = overall120.highestContributingParameter;

  if (result.anomaly.dataQuality === 'INSUFFICIENT') {
    recs.push({
      title: 'Data Sensor Belum Memadai',
      action: `Belum ada histori pembacaan sensor untuk ${pondName}. Pastikan perangkat IoT aktif dan mengirim data pH, suhu, kekeruhan, serta TDS.`,
      severity: 'Perhatian',
    });
    return recs;
  }

  for (const param of WATER_PARAMETERS) {
    const info = result.anomaly.parameters[param];
    if (info.status === 'invalid_data') {
      recs.push({
        title: `Sensor ${info.label} Tidak Valid`,
        action: `Bacaan ${info.label} (${formatParamValue(param, info.value)}) berada di luar rentang fisik sensor. Periksa probe atau kalibrasi perangkat pada ${pondName}.`,
        severity: 'Perhatian',
      });
    } else if (info.reasonCodes.includes('potentially_stuck')) {
      recs.push({
        title: `Sensor ${info.label} Stagnan`,
        action: `Nilai ${info.label} tidak berubah selama ≥60 menit (${formatParamValue(param, info.value)}). Cek koneksi kabel dan kebersihan sensor.`,
        severity: 'Perhatian',
      });
    } else if (
      info.reasonCodes.includes('sudden_increase') ||
      info.reasonCodes.includes('sudden_decrease')
    ) {
      const dir = info.reasonCodes.includes('sudden_increase') ? 'lonjakan' : 'penurunan';
      recs.push({
        title: `Anomali ${info.label}`,
        action: `Terdeteksi ${dir} mendadak pada ${info.label} (${formatParamValue(param, info.value)}). Lakukan pengecekan kondisi air dan aerasi di ${pondName}.`,
        severity: 'Kritis',
      });
    }
  }

  if (overall30.activeViolation || overall120.riskLevel === 'high') {
    const targetParam = topParam ? PARAMETER_LABELS[topParam] : 'parameter air';
    const scoreText =
      overall120.riskScore !== null ? `${Math.round(overall120.riskScore)}/100` : 'tinggi';
    recs.push({
      title: overall30.activeViolation
        ? `Pelanggaran Ambang Aktif (${targetParam})`
        : `Indikator Risiko Tinggi (${scoreText})`,
      action: `${targetParam} menjadi kontributor utama pada ${pondName}. Lakukan inspeksi sirkulasi air, pergantian air parsial, dan evaluasi jadwal pakan (sensor DO & Amonia belum tersedia).`,
      severity: 'Kritis',
    });
  } else if (overall120.riskLevel === 'moderate') {
    const targetParam = topParam ? PARAMETER_LABELS[topParam] : 'parameter air';
    const scoreText =
      overall120.riskScore !== null ? `${Math.round(overall120.riskScore)}/100` : 'sedang';
    recs.push({
      title: `Indikator Risiko Sedang (${scoreText})`,
      action: `${targetParam} mendekati ambang riset dalam 30–120 menit ke depan. Pantau tren berkala dan siapkan sirkulasi air bila tren berlanjut.`,
      severity: 'Perhatian',
    });
  }

  if (result.anomaly.isStale) {
    recs.push({
      title: 'Telemetry Terakhir > 10 Menit Lalu',
      action:
        'Evaluasi dihitung dari bacaan terakhir yang tersedia. Periksa konektivitas node IoT untuk pembaruan real-time.',
      severity: 'Informasi',
    });
  }

  if (recs.length === 0) {
    recs.push({
      title: 'Kondisi Air Stabil (Normal)',
      action: `Seluruh parameter terpantau stabil pada ${pondName} dengan indikator risiko rendah. Pertahankan jadwal pakan dan sirkulasi air.`,
      severity: 'Informasi',
    });
  }

  return recs;
}
