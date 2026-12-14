import type { Pond, PondStatus, TelemetryHistoryPoint, TrendDirection } from '@/lib/types';
import type { PoolTelemetry } from '@/lib/types/pools';
import { derivePondStatus } from './telemetry';

const trendOf = (now?: number | null, prev?: number | null): TrendDirection =>
  now == null || prev == null || now === prev ? 'stable' : now > prev ? 'up' : 'down';

function buildHistoryFromReadings(readings: PoolTelemetry['readings']): TelemetryHistoryPoint[] {
  const tail = readings.slice(-7);
  return tail.map((r, idx) => {
    const d = r.timestamp ? new Date(r.timestamp) : null;
    const label =
      d && !Number.isNaN(d.getTime())
        ? d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        : `T-${tail.length - idx}`;
    return {
      dayLabel: label,
      ph: r.ph ?? 0,
      temperatureC: r.temperature ?? 0,
      dissolvedOxygenMgL: 0, // Sensor DO belum tersedia
      turbidityNtu: r.turbidity ?? 0,
      tdsPpm: r.tds ?? 0,
    };
  });
}

export function mergeTelemetryIntoPond(basePond: Pond | undefined, pool: PoolTelemetry): Pond {
  const latest = pool.latest;
  const previous = pool.readings.at(-2);

  const telemetry = {
    recordedAt: latest?.timestamp ?? basePond?.telemetry.recordedAt ?? '',
    ph: latest?.ph ?? null,
    temperatureC: latest?.temperature ?? null,
    turbidityNtu: latest?.turbidity ?? null,
    tdsPpm: latest?.tds ?? null,
    dissolvedOxygenMgL: null, // Sensor DO belum tersedia pada hardware saat ini
    ammoniaMgL: null,         // Sensor Amonia belum tersedia pada hardware saat ini
    trend: {
      ph: trendOf(latest?.ph, previous?.ph),
      temperatureC: trendOf(latest?.temperature, previous?.temperature),
      turbidityNtu: trendOf(latest?.turbidity, previous?.turbidity),
      dissolvedOxygenMgL: 'stable' as TrendDirection,
      tdsPpm: trendOf(latest?.tds, previous?.tds),
    },
  };

  let derivedStatus: PondStatus = derivePondStatus(telemetry);
  if (pool.status === 'warning' && pool.issues.length >= 2) {
    derivedStatus = 'Kritis';
  } else if (pool.status === 'warning' && derivedStatus === 'Baik') {
    derivedStatus = 'Perhatian';
  } else if (pool.status === 'offline' && pool.sourceType !== 'manual') {
    derivedStatus = 'Perhatian';
  }

  const history = buildHistoryFromReadings(pool.readings);

  return {
    id: pool.poolId,
    farmId: basePond?.farmId ?? 'FARM-0028',
    name: pool.name,
    species: basePond?.species ?? 'Lele',
    status: derivedStatus,
    areaM2: basePond?.areaM2 ?? 200,
    depthM: basePond?.depthM ?? 1.5,
    stockedDate: basePond?.stockedDate ?? '',
    initialPopulation: basePond?.initialPopulation ?? 3000,
    cycleDay: basePond?.cycleDay ?? 1,
    cycleStage: basePond?.cycleStage ?? 'Pertumbuhan',
    imageUrl: basePond?.imageUrl ?? '/images/pond-1.jpg',
    telemetry,
    telemetryHistory: history.length > 0 ? history : (basePond?.telemetryHistory ?? []),
    harvest: basePond?.harvest ?? {
      estimatedBiomassKg: 0,
      avgWeightG: 0,
      targetSizeRangeG: '-',
      survivalRatePct: 0,
      windowStart: '-',
      windowEnd: '-',
      readinessStatus: 'Belum Siap',
      aiConfidencePct: 0,
    },
    feed: basePond?.feed ?? {
      dailyTargetKg: 0,
      realizedTodayKg: 0,
      bsfMaggotSharePct: 0,
      nextFeedTime: '16:30 WIB',
    },
    activeInsight: basePond?.activeInsight,
    sensor: {
      health: pool.status,
      issues: pool.issues,
      locationGroup: pool.locationGroup,
      sourceType: pool.sourceType,
      error: pool.error,
      readings: pool.readings.slice(-15).reverse(),
    },
  };
}

export async function fetchSensorPonds(existingPonds: Pond[] = []): Promise<Pond[]> {
  const res = await fetch('/api/pools/telemetry', { cache: 'no-store' });
  if (!res.ok) throw new Error(`API kolam menjawab HTTP ${res.status}`);
  const { pools } = (await res.json()) as { pools: PoolTelemetry[] };
  const byId = new Map(existingPonds.map((p) => [p.id, p]));
  return pools.map((p) => mergeTelemetryIntoPond(byId.get(p.poolId), p));
}

export function sensorSummary(pond: Pond): string {
  const sensor = pond.sensor;
  if (!sensor) return 'Terhubung';
  const state =
    sensor.health === 'offline'
      ? sensor.sourceType === 'manual'
        ? 'Input Manual'
        : 'Sensor Offline'
      : sensor.health === 'safe'
      ? 'Semua parameter terpantau aman'
      : sensor.issues.join(', ');
  const time = pond.telemetry.recordedAt
    ? new Date(pond.telemetry.recordedAt).toLocaleString('id-ID', { dateStyle: 'short', timeStyle: 'short' })
    : 'belum ada data';
  return `${state} · ${time}`;
}
