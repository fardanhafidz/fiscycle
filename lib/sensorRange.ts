import type { NormalizedReading, PoolTelemetry } from '@/lib/types/pools';

export type ChartTimeRange = '1d' | '7d';
export type ChartMetricKey = 'ph' | 'temperatureC' | 'turbidityNtu' | 'tdsPpm';

export interface ChartBucketPoint {
  label: string;
  timestamp: string;
  ph: number | null;
  temperatureC: number | null;
  turbidityNtu: number | null;
  tdsPpm: number | null;
  count: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function formatPointLabel(ms: number, range: ChartTimeRange): string {
  const date = new Date(ms);
  if (range === '1d') {
    return date.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

function avgNullable(nums: (number | null)[]): number | null {
  const valid = nums.filter((n): n is number => n !== null && Number.isFinite(n));
  if (valid.length === 0) return null;
  return valid.reduce((acc, v) => acc + v, 0) / valid.length;
}

export async function fetchPondRangeReadings(
  pondId: string,
  range: ChartTimeRange,
  anchorIso?: string | null,
  signal?: AbortSignal
): Promise<NormalizedReading[]> {
  const parsedAnchor = anchorIso ? Date.parse(anchorIso) : NaN;
  const toMs = Number.isFinite(parsedAnchor) ? parsedAnchor : Date.now();
  const windowMs = range === '1d' ? DAY_MS : 7 * DAY_MS;

  const fromIso = new Date(toMs - windowMs).toISOString();
  const toIso = new Date(toMs).toISOString();

  const res = await fetch(
    `/api/pools/telemetry?from=${encodeURIComponent(fromIso)}&to=${encodeURIComponent(toIso)}`,
    { cache: 'no-store', signal }
  );
  if (!res.ok) {
    throw new Error(`API telemetri menjawab HTTP ${res.status}`);
  }

  const json = (await res.json()) as { pools?: PoolTelemetry[] };
  const pools = json.pools ?? [];
  const matched = pools.find((p) => p.poolId === pondId) ?? pools[0];
  if (!matched) return [];

  return [...matched.readings].sort((a, b) =>
    (a.timestamp ?? '').localeCompare(b.timestamp ?? '')
  );
}

export function bucketReadingsForChart(
  readings: NormalizedReading[],
  range: ChartTimeRange,
  maxBuckets = 24
): ChartBucketPoint[] {
  const withMs = readings
    .map((r) => {
      const ms = r.timestamp ? Date.parse(r.timestamp) : NaN;
      return Number.isFinite(ms) ? { r, ms } : null;
    })
    .filter((item): item is { r: NormalizedReading; ms: number } => item !== null)
    .sort((a, b) => a.ms - b.ms);

  if (withMs.length === 0) return [];

  if (withMs.length <= maxBuckets) {
    return withMs.map(({ r, ms }) => ({
      label: formatPointLabel(ms, range),
      timestamp: r.timestamp ?? new Date(ms).toISOString(),
      ph: r.ph,
      temperatureC: r.temperature,
      turbidityNtu: r.turbidity,
      tdsPpm: r.tds,
      count: 1,
    }));
  }

  const minMs = withMs[0].ms;
  const maxMs = withMs[withMs.length - 1].ms;
  const totalSpan = Math.max(1, maxMs - minMs);
  const bucketCount = Math.max(2, maxBuckets);
  const sliceMs = totalSpan / bucketCount;

  const buckets: Array<typeof withMs> = Array.from(
    { length: bucketCount },
    () => []
  );

  for (const item of withMs) {
    const rawIdx = Math.floor((item.ms - minMs) / sliceMs);
    const idx = Math.min(bucketCount - 1, Math.max(0, rawIdx));
    buckets[idx].push(item);
  }

  const result: ChartBucketPoint[] = [];
  for (const grp of buckets) {
    if (grp.length === 0) continue;
    const midMs = grp[Math.floor(grp.length / 2)].ms;
    result.push({
      label: formatPointLabel(midMs, range),
      timestamp: new Date(midMs).toISOString(),
      ph: avgNullable(grp.map((g) => g.r.ph)),
      temperatureC: avgNullable(grp.map((g) => g.r.temperature)),
      turbidityNtu: avgNullable(grp.map((g) => g.r.turbidity)),
      tdsPpm: avgNullable(grp.map((g) => g.r.tds)),
      count: grp.length,
    });
  }

  return result;
}

export function getMetricValue(
  pt: ChartBucketPoint,
  metric: ChartMetricKey
): number | null {
  if (metric === 'ph') return pt.ph;
  if (metric === 'temperatureC') return pt.temperatureC;
  if (metric === 'turbidityNtu') return pt.turbidityNtu;
  return pt.tdsPpm;
}
