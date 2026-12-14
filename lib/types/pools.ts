export type PoolHealth = 'safe' | 'warning' | 'offline';

export interface NormalizedReading {
  poolId: string;
  timestamp: string | null; // ISO
  ph: number | null;
  tds: number | null;
  temperature: number | null;
  turbidity: number | null;
}

/** Bentuk yang dikirim ke browser. URL sumber dan token tidak pernah disertakan. */
export interface PoolTelemetry {
  poolId: string;
  name: string;
  locationGroup: string | null;
  sourceType: 'supabase' | 'firebase' | 'manual';
  status: PoolHealth;
  issues: string[];
  latest: NormalizedReading | null;
  readings: NormalizedReading[]; // kronologis, terbaru di akhir
  error?: string;
}
