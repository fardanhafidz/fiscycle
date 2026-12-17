import type {
  WaterAiEngine,
  WaterAnomalyReport,
  WaterRiskReport,
} from '@/lib/ai/waterV3';
import type {
  FishOrder,
  WaterTelemetry,
  PondStatus,
  AiInsight,
  AllocationSuggestion,
  IoTDevice,
} from '@/lib/types';

export interface AiHealthResponse {
  ok: boolean;
  mode: 'LIVE_FASTAPI' | 'DETERMINISTIC_FALLBACK';
  service?: string;
  services?: Record<string, { ready: boolean; [key: string]: unknown }>;
  upstream?: unknown;
}

export interface WaterAnalysisResponse {
  ok: boolean;
  mode?: 'LIVE_FASTAPI' | 'DETERMINISTIC_FALLBACK';
  aiEngine?: WaterAiEngine;
  releaseVersion?: string;
  pondId: string;
  pondName: string;
  species: string;
  status: PondStatus;
  activeInsight?: AiInsight | null;
  telemetry: WaterTelemetry;
  anomaly?: WaterAnomalyReport | null;
  risk?: WaterRiskReport | null;
  recommendations: Array<{
    title: string;
    action: string;
    severity: string;
  }>;
}

export interface SupplyMatchResponse {
  ok: boolean;
  mode: string;
  orderId: string;
  order?: Partial<FishOrder>;
  topMatch?: AllocationSuggestion | null;
  recommendations: AllocationSuggestion[];
}

export interface BsfForecastResponse {
  ok: boolean;
  mode: string;
  domain?: string;
  model?: string;
  result?: {
    predicted_weight_mg?: number;
    lower_bound_mg?: number | null;
    upper_bound_mg?: number | null;
    bioconversion_efficiency_pct?: number;
    recommended_feed_ratio?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface PondTelemetryResponse {
  ok: boolean;
  pools?: Array<{
    poolId: string;
    name: string;
    locationGroup: string | null;
    sourceType: 'supabase' | 'firebase' | 'manual';
    status: 'safe' | 'warning' | 'offline';
    issues: string[];
    latest: {
      poolId: string;
      timestamp: string | null;
      ph: number | null;
      tds: number | null;
      temperature: number | null;
      turbidity: number | null;
    } | null;
  }>;
  devices?: IoTDevice[];
}

export const FiscycleAiClient = {
  async checkHealth(): Promise<AiHealthResponse> {
    try {
      const res = await fetch('/api/ai/bridge', {
        headers: { Accept: 'application/json' },
      });
      return await res.json();
    } catch {
      return {
        ok: true,
        mode: 'DETERMINISTIC_FALLBACK',
        service: 'fiscycle-client-offline-fallback',
      };
    }
  },

  async fetchWaterAnalysis(pondId: string): Promise<WaterAnalysisResponse> {
    const res = await fetch(`/api/ai/recommend/${pondId}`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Gagal memuat analisis AI untuk kolam ${pondId} (HTTP ${res.status})`);
    }
    return await res.json();
  },

  async fetchSupplyMatching(
    orderOrId: string | Partial<FishOrder>
  ): Promise<SupplyMatchResponse> {
    const payload =
      typeof orderOrId === 'string'
        ? { orderId: orderOrId }
        : { order: orderOrId };

    const res = await fetch('/api/ai/match-supply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Gagal memuat rekomendasi pasokan AI (HTTP ${res.status})`);
    }
    return await res.json();
  },

  async fetchBsfForecast(payload: Record<string, unknown>): Promise<BsfForecastResponse> {
    const res = await fetch('/api/ai/bridge', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        domain: 'bsf_b1',
        payload,
      }),
    });

    if (!res.ok) {
      throw new Error(`Gagal memuat prediksi biokonversi BSF (HTTP ${res.status})`);
    }
    return await res.json();
  },

  async fetchTelemetry(): Promise<PondTelemetryResponse> {
    const res = await fetch('/api/pools/telemetry', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    if (!res.ok) {
      throw new Error(`Gagal memuat telemetri IoT (HTTP ${res.status})`);
    }
    return await res.json();
  },
};
