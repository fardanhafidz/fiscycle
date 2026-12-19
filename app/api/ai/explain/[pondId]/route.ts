import { NextResponse, type NextRequest } from 'next/server';
import {
  computeWaterExplainSignature,
  explainWaterAnalysis,
  hydrateCachedExplanationValues,
  type ExplainCacheStatus,
  type ExplainWaterInput,
  type WaterAiExplanation,
} from '@/lib/ai/explainWater';
import {
  buildWaterV3Payload,
  computeLocalWaterV3,
  parseUpstreamWaterV3Response,
  resolveWaterThresholds,
  type WaterAiAnalysisResult,
} from '@/lib/ai/waterV3';
import { mergeTelemetryIntoPond } from '@/lib/sensorPonds';
import { getDb } from '@/lib/server/db';
import { mapPoolRowToPond } from '@/lib/server/mappers';
import { getPoolById } from '@/lib/server/pools/registry';
import { getPoolTelemetry } from '@/lib/server/pools/service';
import type { NormalizedReading } from '@/lib/types/pools';

const DAILY_TTL_MS = 24 * 60 * 60 * 1000;
const MANUAL_COOLDOWN_MS = 2 * 60 * 1000;

interface CachedExplainEntry {
  signature: string;
  explanation: WaterAiExplanation;
  createdAtMs: number;
}

const memoryExplainCache = new Map<string, CachedExplainEntry>();

function isValidCachedExplanation(value: unknown): value is WaterAiExplanation {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Partial<WaterAiExplanation>;
  return Boolean(
    obj.mode === 'LIVE_LLM' &&
      typeof obj.headline === 'string' &&
      typeof obj.summary === 'string' &&
      Array.isArray(obj.dataInterpretation) &&
      obj.modelInterpretation &&
      Array.isArray(obj.priorityActions)
  );
}

async function readLatestCachedExplanation(
  pondId: string
): Promise<CachedExplainEntry | null> {
  if (process.env.DATABASE_URL) {
    try {
      const sql = getDb();
      const rows = (await sql`
        SELECT request_payload, response_payload, created_at
        FROM ai_inference_logs
        WHERE domain = 'water_xai_llm'
          AND execution_mode = 'LIVE_LLM'
          AND request_payload->>'pondId' = ${pondId}
        ORDER BY created_at DESC
        LIMIT 1
      `) as Array<{
        request_payload: Record<string, unknown> | null;
        response_payload: unknown;
        created_at: string | Date;
      }>;

      const row = rows[0];
      if (row && isValidCachedExplanation(row.response_payload)) {
        const createdAtMs = new Date(row.created_at).getTime();
        const rawSig = row.request_payload?.stateSignature;
        if (Number.isFinite(createdAtMs) && typeof rawSig === 'string' && rawSig.length > 0) {
          const entry: CachedExplainEntry = {
            signature: rawSig,
            explanation: row.response_payload,
            createdAtMs,
          };
          memoryExplainCache.set(pondId, entry);
          return entry;
        }
      }
    } catch {
      // Fall back to in-memory cache if DB read is temporarily unavailable
    }
  }

  return memoryExplainCache.get(pondId) ?? null;
}

async function logExplainInference(
  mode: string,
  reqPayload: unknown,
  resPayload: unknown
) {
  try {
    if (!process.env.DATABASE_URL) return;
    const sql = getDb();
    await sql`
      INSERT INTO ai_inference_logs (domain, execution_mode, request_payload, response_payload)
      VALUES ('water_xai_llm', ${mode}, ${JSON.stringify(reqPayload)}::jsonb, ${JSON.stringify(resPayload)}::jsonb)
    `;
  } catch {
    // Non-blocking audit log
  }
}

async function getOrGenerateExplanation(
  pondId: string,
  input: ExplainWaterInput,
  force: boolean
): Promise<WaterAiExplanation> {
  const stateSignature = computeWaterExplainSignature(input);
  const cachedEntry = await readLatestCachedExplanation(pondId);
  const nowMs = Date.now();

  if (cachedEntry) {
    const ageMs = Math.max(0, nowMs - cachedEntry.createdAtMs);
    const sameLabel = cachedEntry.signature === stateSignature;
    const cachedAt = new Date(cachedEntry.createdAtMs).toISOString();
    const nextAutoRefreshAt = new Date(
      cachedEntry.createdAtMs + DAILY_TTL_MS
    ).toISOString();

    if (sameLabel && ageMs < DAILY_TTL_MS) {
      if (!force) {
        return {
          ...hydrateCachedExplanationValues(cachedEntry.explanation, input),
          cached: true,
          cacheStatus: 'CACHED_STABLE_24H',
          stateSignature,
          cachedAt,
          nextAutoRefreshAt,
        };
      }

      if (ageMs < MANUAL_COOLDOWN_MS) {
        const cooldownRemainingSec = Math.max(
          1,
          Math.ceil((MANUAL_COOLDOWN_MS - ageMs) / 1000)
        );
        return {
          ...hydrateCachedExplanationValues(cachedEntry.explanation, input),
          cached: true,
          cacheStatus: 'COOLDOWN_ACTIVE',
          stateSignature,
          cachedAt,
          nextAutoRefreshAt,
          cooldownRemainingSec,
        };
      }
    }
  }

  let cacheStatus: ExplainCacheStatus = 'GENERATED_INITIAL';
  if (cachedEntry) {
    if (cachedEntry.signature !== stateSignature) {
      cacheStatus = 'REFRESHED_LABEL_CHANGE';
    } else if (force) {
      cacheStatus = 'REFRESHED_MANUAL';
    } else {
      cacheStatus = 'REFRESHED_DAILY_TTL';
    }
  }

  const fresh = await explainWaterAnalysis(input);
  const freshMs = Date.parse(fresh.generatedAt) || nowMs;
  const enriched: WaterAiExplanation = {
    ...fresh,
    cached: false,
    cacheStatus,
    stateSignature,
    cachedAt: fresh.generatedAt,
    nextAutoRefreshAt: new Date(freshMs + DAILY_TTL_MS).toISOString(),
  };

  if (enriched.mode === 'LIVE_LLM') {
    memoryExplainCache.set(pondId, {
      signature: stateSignature,
      explanation: enriched,
      createdAtMs: freshMs,
    });
  }

  await logExplainInference(
    enriched.mode,
    {
      pondId,
      engine: input.analysis.engine,
      stateSignature,
      cacheStatus,
    },
    enriched
  );

  return enriched;
}

async function resolveLivePondAnalysis(pondId: string): Promise<{
  pondName: string;
  species: string;
  cycleDay: number | null;
  telemetry: ExplainWaterInput['telemetry'];
  analysis: WaterAiAnalysisResult;
} | null> {
  const poolRow = await getPoolById(pondId);
  if (!poolRow) return null;

  const basePond = mapPoolRowToPond(poolRow);
  const liveTelemetry = await getPoolTelemetry(poolRow);
  const pond = mergeTelemetryIntoPond(basePond, liveTelemetry);

  const nowMs = Date.now();
  const readings: NormalizedReading[] = [...(liveTelemetry.readings || [])].slice(-100);
  const thresholds = resolveWaterThresholds(poolRow);
  const latestForParse = readings[readings.length - 1] ?? null;

  const waterV3Url = (process.env.FISCYCLE_WATER_V3_URL || '').replace(/\/+$/, '');
  const waterV3Token =
    process.env.FISCYCLE_WATER_V3_TOKEN || process.env.FISCYCLE_AI_TOKEN || '';
  const waterV3PoolId = process.env.FISCYCLE_WATER_V3_POOL_ID || 'catfish_control';

  let analysis: WaterAiAnalysisResult | null = null;
  const upstreamPayload = buildWaterV3Payload(
    readings,
    waterV3PoolId,
    'shadow',
    nowMs
  );

  if (waterV3Url && upstreamPayload.readings.length > 0) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      if (waterV3Token) {
        headers.Authorization = `Bearer ${waterV3Token}`;
      }
      const upstreamRes = await fetch(`${waterV3Url}/predict/all?view=grouped`, {
        method: 'POST',
        headers,
        body: JSON.stringify(upstreamPayload),
        signal: AbortSignal.timeout(8000),
      });
      if (upstreamRes.ok) {
        const rawJson: unknown = await upstreamRes.json();
        analysis = parseUpstreamWaterV3Response(rawJson, thresholds, latestForParse);
      }
    } catch {
      // Fall back to local V3 engine
    }
  }

  if (!analysis) {
    analysis = computeLocalWaterV3(readings, poolRow, nowMs);
  }

  return {
    pondName: pond.name,
    species: pond.species,
    cycleDay: pond.cycleDay,
    telemetry: {
      ph: pond.telemetry.ph ?? null,
      temperatureC: pond.telemetry.temperatureC ?? null,
      turbidityNtu: pond.telemetry.turbidityNtu ?? null,
      tdsPpm: pond.telemetry.tdsPpm ?? null,
      recordedAt: pond.telemetry.recordedAt || null,
    },
    analysis,
  };
}

function isUsableAnalysis(candidate: unknown): candidate is WaterAiAnalysisResult {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Partial<WaterAiAnalysisResult>;
  return Boolean(
    obj.anomaly &&
      obj.anomaly.parameters &&
      obj.risk &&
      obj.risk.overallByHorizon &&
      obj.risk.thresholds
  );
}

function parseForceParam(raw: string | null): boolean {
  if (!raw) return false;
  const normalized = raw.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes';
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ pondId: string }> }
) {
  const { pondId } = await context.params;
  const force = parseForceParam(new URL(req.url).searchParams.get('force'));

  const resolved = await resolveLivePondAnalysis(pondId);
  if (!resolved) {
    return NextResponse.json(
      { ok: false, error: `Kolam dengan ID '${pondId}' tidak ditemukan.` },
      { status: 404 }
    );
  }

  const explanation = await getOrGenerateExplanation(pondId, resolved, force);

  return NextResponse.json({
    ok: true,
    pondId,
    explanation,
  });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ pondId: string }> }
) {
  const { pondId } = await context.params;
  let body: (Partial<ExplainWaterInput> & { force?: boolean }) | null = null;
  try {
    body = (await req.json()) as Partial<ExplainWaterInput> & { force?: boolean };
  } catch {
    body = null;
  }

  const force = Boolean(body?.force);
  let input: ExplainWaterInput | null = null;

  if (body && isUsableAnalysis(body.analysis) && body.telemetry) {
    const fallbackForecast =
      body.analysis.forecast ?? computeLocalWaterV3([], null).forecast;
    input = {
      pondName: body.pondName || 'Kolam Tambak',
      species: body.species || 'Lele',
      cycleDay: body.cycleDay ?? null,
      telemetry: {
        ph: body.telemetry.ph ?? null,
        temperatureC: body.telemetry.temperatureC ?? null,
        turbidityNtu: body.telemetry.turbidityNtu ?? null,
        tdsPpm: body.telemetry.tdsPpm ?? null,
        recordedAt: body.telemetry.recordedAt ?? null,
      },
      analysis: {
        ...body.analysis,
        forecast: fallbackForecast,
      },
    };
  } else {
    input = await resolveLivePondAnalysis(pondId);
  }

  if (!input) {
    return NextResponse.json(
      { ok: false, error: `Kolam dengan ID '${pondId}' tidak ditemukan.` },
      { status: 404 }
    );
  }

  const explanation = await getOrGenerateExplanation(pondId, input, force);

  return NextResponse.json({
    ok: true,
    pondId,
    explanation,
  });
}
