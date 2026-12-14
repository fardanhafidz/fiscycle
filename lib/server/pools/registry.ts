import { getDb } from '../db';

export interface PoolRow {
  id: string;
  user_id: string;
  farm_id: string | null;
  name: string;
  location_group: string | null;
  source_type: 'supabase' | 'firebase' | 'manual';
  endpoint_url: string;
  target_resource: string;
  source_pool_id: string | null;
  auth_token: string | null;
  ph_min: string | null;
  ph_max: string | null;
  temp_min: string | null;
  temp_max: string | null;
  tds_max: number | null;
  turbidity_max: string | null;
  species: string | null;
  area_m2: number | null;
  depth_m: string | null;
  stocked_date: string | Date | null;
  initial_population: number | null;
  cycle_day: number | null;
  cycle_stage: string | null;
  image_url: string | null;
  estimated_biomass_kg: string | null;
  avg_weight_g: string | null;
  target_size_range_g: string | null;
  survival_rate_pct: string | null;
  harvest_window_start: string | Date | null;
  harvest_window_end: string | Date | null;
  readiness_status: string | null;
  ai_confidence_pct: number | null;
  daily_feed_target_kg: string | null;
  realized_feed_today_kg: string | null;
  bsf_maggot_share_pct: string | null;
  next_feed_time: string | null;
}

export async function listPools(userId: string): Promise<PoolRow[]> {
  const sql = getDb();
  const rows = await sql`
    SELECT * FROM pools WHERE user_id = ${userId} AND is_active = TRUE ORDER BY created_at ASC, name ASC`;
  return rows as PoolRow[];
}

export async function listAllPools(): Promise<PoolRow[]> {
  const sql = getDb();
  const rows = await sql`
    SELECT * FROM pools WHERE is_active = TRUE ORDER BY created_at ASC, name ASC`;
  return rows as PoolRow[];
}

export async function getPoolById(poolId: string): Promise<PoolRow | null> {
  const sql = getDb();
  const rows = await sql`
    SELECT * FROM pools WHERE id::text = ${poolId} AND is_active = TRUE LIMIT 1`;
  return (rows[0] as PoolRow | undefined) ?? null;
}
