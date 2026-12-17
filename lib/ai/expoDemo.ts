import type { Pond } from '../types/auth-mitra';
import type { NormalizedReading } from '../types/pools';
import {
  computeLocalWaterV3,
  isValidReadingValue,
  sanitizeReadings,
  type RiskLevel,
  type WaterAiAnalysisResult,
  type WaterParameter,
} from './waterV3';

export type ExpoScenarioId =
  | 'live'
  | 'ph_spike'
  | 'turbidity_tds_high'
  | 'stuck_sensor';

export interface ExpoScenarioMeta {
  id: ExpoScenarioId;
  label: string;
  hint: string;
}

export const EXPO_SCENARIOS: readonly ExpoScenarioMeta[] = [
  {
    id: 'live',
    label: 'IoT Live',
    hint: 'Data sensor real-time langsung dari perangkat kolam',
  },
  {
    id: 'ph_spike',
    label: 'Lonjakan pH',
    hint: 'Simulasi lonjakan pH mendadak (+1,15 pH) di atas data live',
  },
  {
    id: 'turbidity_tds_high',
    label: 'Keruh & TDS Tinggi',
    hint: 'Simulasi 3 bacaan berturut-turut melewati ambang NTU & TDS',
  },
  {
    id: 'stuck_sensor',
    label: 'Sensor Stagnan',
    hint: 'Simulasi pembacaan sensor beku selama ≥60 menit',
  },
] as const;

function latestValidOrFallback(
  readings: NormalizedReading[],
  nowMs: number
): { ph: number; temperature: number; turbidity: number; tds: number } {
  const cleaned = sanitizeReadings(readings, nowMs);
  let ph = 7.1;
  let temperature = 27.8;
  let turbidity = 16.0;
  let tds = 250;

  for (let i = cleaned.length - 1; i >= 0; i--) {
    const row = cleaned[i];
    if (isValidReadingValue('ph', row.ph)) {
      ph = row.ph as number;
      break;
    }
  }
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const row = cleaned[i];
    if (isValidReadingValue('temperature', row.temperature)) {
      temperature = row.temperature as number;
      break;
    }
  }
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const row = cleaned[i];
    if (isValidReadingValue('turbidity', row.turbidity)) {
      turbidity = row.turbidity as number;
      break;
    }
  }
  for (let i = cleaned.length - 1; i >= 0; i--) {
    const row = cleaned[i];
    if (isValidReadingValue('tds', row.tds)) {
      tds = row.tds as number;
      break;
    }
  }

  return { ph, temperature, turbidity, tds };
}

export function buildExpoScenarioReadings(
  baseReadings: NormalizedReading[],
  pondId: string,
  scenario: ExpoScenarioId,
  nowMs = Date.now()
): NormalizedReading[] {
  if (scenario === 'live') {
    return baseReadings;
  }

  const base = latestValidOrFallback(baseReadings, nowMs);

  if (scenario === 'ph_spike') {
    const rows: NormalizedReading[] = [];
    for (let i = 0; i < 8; i++) {
      const tsMs = nowMs - (7 - i) * 5 * 60_000;
      const phVal =
        i === 7
          ? Math.min(13.5, Math.max(8.2, Number((base.ph + 1.15).toFixed(2))))
          : Number((base.ph + (i % 2) * 0.02).toFixed(2));
      rows.push({
        poolId: pondId,
        timestamp: new Date(tsMs).toISOString(),
        ph: phVal,
        temperature: base.temperature,
        turbidity: base.turbidity,
        tds: base.tds,
      });
    }
    return rows;
  }

  if (scenario === 'turbidity_tds_high') {
    const rows: NormalizedReading[] = [];
    const elevatedTurb = Number(Math.max(96.5, base.turbidity + 40).toFixed(1));
    const elevatedTds = Math.round(Math.max(615, base.tds + 220));
    for (let i = 0; i < 8; i++) {
      const tsMs = nowMs - (7 - i) * 5 * 60_000;
      const isElevated = i >= 5;
      rows.push({
        poolId: pondId,
        timestamp: new Date(tsMs).toISOString(),
        ph: base.ph,
        temperature: base.temperature,
        turbidity: isElevated ? elevatedTurb : base.turbidity,
        tds: isElevated ? elevatedTds : base.tds,
      });
    }
    return rows;
  }

  // scenario === 'stuck_sensor'
  const rows: NormalizedReading[] = [];
  for (let i = 0; i < 14; i++) {
    const tsMs = nowMs - (13 - i) * 5 * 60_000;
    rows.push({
      poolId: pondId,
      timestamp: new Date(tsMs).toISOString(),
      ph: base.ph,
      temperature: base.temperature,
      turbidity: base.turbidity,
      tds: base.tds,
    });
  }
  return rows;
}

export function extractPondReadingsForAi(
  pond: Pond,
  nowMs = Date.now()
): NormalizedReading[] {
  const sensorReadings = pond.sensor?.readings ?? [];
  if (sensorReadings.length > 0) {
    return sensorReadings;
  }

  const { ph, temperatureC, turbidityNtu, tdsPpm, recordedAt } = pond.telemetry;
  if (
    ph == null &&
    temperatureC == null &&
    turbidityNtu == null &&
    tdsPpm == null
  ) {
    return [];
  }

  const parsedTs = recordedAt ? Date.parse(recordedAt) : NaN;
  const timestamp = Number.isFinite(parsedTs)
    ? new Date(parsedTs).toISOString()
    : new Date(nowMs).toISOString();

  return [
    {
      poolId: pond.id,
      timestamp,
      ph: ph ?? null,
      temperature: temperatureC ?? null,
      turbidity: turbidityNtu ?? null,
      tds: tdsPpm ?? null,
    },
  ];
}

export interface FleetHighestRiskPond {
  pondId: string;
  pondName: string;
  species: string;
  riskScore: number;
  riskLevel: RiskLevel;
  activeViolation: boolean;
  topParameter: WaterParameter | null;
}

export interface FleetWaterAiSummary {
  totalPonds: number;
  liveSensorPonds: number;
  normalCount: number;
  warningCount: number;
  anomalyCount: number;
  highestRiskPond: FleetHighestRiskPond | null;
  perPond: Record<string, WaterAiAnalysisResult>;
}

export function computeFleetWaterAiSummary(
  ponds: Pond[],
  nowMs = Date.now()
): FleetWaterAiSummary {
  let liveSensorPonds = 0;
  let normalCount = 0;
  let warningCount = 0;
  let anomalyCount = 0;
  let highestRiskPond: FleetHighestRiskPond | null = null;
  const perPond: Record<string, WaterAiAnalysisResult> = {};

  for (const pond of ponds) {
    const readings = extractPondReadingsForAi(pond, nowMs);
    const analysis = computeLocalWaterV3(readings, null, nowMs);
    perPond[pond.id] = analysis;

    if (analysis.anomaly.historyAvailable > 0) {
      liveSensorPonds += 1;
    }

    if (analysis.anomaly.status === 'normal') {
      normalCount += 1;
    } else if (analysis.anomaly.status === 'warning') {
      warningCount += 1;
    } else if (
      analysis.anomaly.status === 'anomaly' ||
      analysis.anomaly.status === 'invalid_data'
    ) {
      anomalyCount += 1;
    }

    const overall30 = analysis.risk.overallByHorizon[30];
    if (
      overall30.riskScore !== null &&
      overall30.riskLevel !== null &&
      (highestRiskPond === null || overall30.riskScore > highestRiskPond.riskScore)
    ) {
      highestRiskPond = {
        pondId: pond.id,
        pondName: pond.name,
        species: pond.species,
        riskScore: overall30.riskScore,
        riskLevel: overall30.riskLevel,
        activeViolation: overall30.activeViolation === true,
        topParameter: overall30.highestContributingParameter,
      };
    }
  }

  return {
    totalPonds: ponds.length,
    liveSensorPonds,
    normalCount,
    warningCount,
    anomalyCount,
    highestRiskPond,
    perPond,
  };
}
