import type { NormalizedReading } from '../../types/pools';
import type { PoolRow } from './registry';

export interface Range {
  from?: string;
  to?: string;
}

const LATEST_LIMIT = 100;
const PAGE_SIZE = 1000;
const MAX_PAGES = 5;

const toNum = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const toTemperature = (v: unknown): number | null => {
  const n = toNum(v);
  return n === null || n <= -100 ? null : n;
};

function toIso(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  const date = Number.isFinite(n) ? new Date(n < 1e12 ? n * 1000 : n) : new Date(String(v));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

async function getJson(url: string, headers?: HeadersInit): Promise<unknown> {
  const res = await fetch(url, { headers, cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Sumber data menjawab HTTP ${res.status}`);
  return res.json();
}

const base = (url: string) => url.replace(/\/+$/, '');

type Raw = Record<string, unknown>;

async function fetchSupabase(pool: PoolRow, { from, to }: Range): Promise<NormalizedReading[]> {
  if (!pool.endpoint_url || !pool.target_resource) return [];
  const ranged = Boolean(from || to);
  const params = new URLSearchParams({ select: 'created_at,ph,tds,temperature,turbidity' });
  if (pool.source_pool_id) params.set('pool_id', `eq.${pool.source_pool_id}`);
  if (from) params.append('created_at', `gte.${from}`);
  if (to) params.append('created_at', `lte.${to}`);
  params.set('order', ranged ? 'created_at.asc' : 'created_at.desc');
  params.set('limit', String(ranged ? PAGE_SIZE : LATEST_LIMIT));

  const headers: HeadersInit = pool.auth_token ? { apikey: pool.auth_token } : {};
  const rows: Raw[] = [];
  for (let page = 0; page < (ranged ? MAX_PAGES : 1); page++) {
    params.set('offset', String(page * PAGE_SIZE));
    const batch = (await getJson(
      `${base(pool.endpoint_url)}/rest/v1/${pool.target_resource}?${params}`,
      headers
    )) as Raw[];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
  }
  if (!ranged) rows.reverse();

  return rows.map((r) => ({
    poolId: pool.id,
    timestamp: toIso(r.created_at),
    ph: toNum(r.ph),
    tds: toNum(r.tds),
    temperature: toTemperature(r.temperature),
    turbidity: toNum(r.turbidity),
  }));
}

export function normalizeFirebase(
  poolId: string,
  payload: unknown,
  { from, to }: Range = {}
): NormalizedReading[] {
  if (!payload || typeof payload !== 'object') return [];
  const values = Object.values(payload as Raw);
  const isMap = values.length > 0 && values.every((v) => v === null || typeof v === 'object');
  const items = (isMap ? values.filter(Boolean) : [payload]) as Raw[];

  const readings = items.map((r) => ({
    poolId,
    timestamp: toIso(r.timestamp ?? r.created_at ?? r.ts),
    ph: toNum(r.pH ?? r.ph),
    tds: toNum(r.tds),
    temperature: toTemperature(r.suhu ?? r.temperature),
    turbidity: toNum(r.turbidity),
  }));

  readings.sort((a, b) => (a.timestamp ?? '').localeCompare(b.timestamp ?? ''));

  if (!from && !to) return readings.slice(-LATEST_LIMIT);
  return readings.filter(
    (r) =>
      r.timestamp !== null &&
      (!from || r.timestamp >= from) &&
      (!to || r.timestamp <= to)
  );
}

async function fetchFirebase(pool: PoolRow, range: Range): Promise<NormalizedReading[]> {
  if (!pool.endpoint_url || !pool.target_resource) return [];
  const path = pool.target_resource.replace(/^\/+|\/+$/g, '');
  const auth = pool.auth_token ? `?auth=${encodeURIComponent(pool.auth_token)}` : '';
  const payload = await getJson(`${base(pool.endpoint_url)}/${path}.json${auth}`);
  return normalizeFirebase(pool.id, payload, range);
}

export async function fetchReadings(pool: PoolRow, range: Range = {}): Promise<NormalizedReading[]> {
  if (pool.source_type === 'manual') return [];
  return pool.source_type === 'firebase' ? fetchFirebase(pool, range) : fetchSupabase(pool, range);
}
