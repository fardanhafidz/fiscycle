import type { NormalizedReading, PoolHealth, PoolTelemetry } from '../../types/pools';
import { fetchReadings, type Range } from './adapters';
import type { PoolRow } from './registry';

export function evaluateHealth(
  pool: PoolRow,
  latest: NormalizedReading | null
): { status: PoolHealth; issues: string[] } {
  const { ph = null, tds = null, temperature = null, turbidity = null } = latest ?? {};
  if ([ph, tds, temperature, turbidity].every((v) => v === null)) {
    return { status: 'offline', issues: [] };
  }

  const issues: string[] = [];
  const check = (value: number | null, limit: string | number | null, above: boolean, label: string) => {
    if (value === null || limit === null) return;
    if (above ? value > Number(limit) : value < Number(limit)) issues.push(label);
  };
  check(ph, pool.ph_min, false, 'pH Asam');
  check(ph, pool.ph_max, true, 'pH Basa');
  check(temperature, pool.temp_min, false, 'Air Dingin');
  check(temperature, pool.temp_max, true, 'Air Panas');
  check(tds, pool.tds_max, true, 'TDS Tinggi');
  check(turbidity, pool.turbidity_max, true, 'Air Keruh');

  return { status: issues.length ? 'warning' : 'safe', issues };
}

export async function getPoolTelemetry(pool: PoolRow, range: Range = {}): Promise<PoolTelemetry> {
  const meta = {
    poolId: pool.id,
    name: pool.name,
    locationGroup: pool.location_group,
    sourceType: pool.source_type,
  };
  try {
    const readings = await fetchReadings(pool, range);
    const latest = readings.at(-1) ?? null;
    return { ...meta, ...evaluateHealth(pool, latest), latest, readings };
  } catch (error) {
    console.error(`Gagal membaca sumber kolam ${pool.name}`, error);
    return {
      ...meta,
      status: 'offline',
      issues: [],
      latest: null,
      readings: [],
      error: 'Sumber data tidak dapat dibaca',
    };
  }
}
