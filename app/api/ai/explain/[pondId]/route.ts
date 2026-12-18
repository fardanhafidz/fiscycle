import { NextResponse, type NextRequest } from 'next/server';
import {
  explainWaterAnalysis,
  type ExplainWaterInput,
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

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ pondId: string }> }
) {
  const { pondId } = await context.params;
  const resolved = await resolveLivePondAnalysis(pondId);
  if (!resolved) {
    return NextResponse.json(
      { ok: false, error: `Kolam dengan ID '${pondId}' tidak ditemukan.` },
      { status: 404 }
    );
  }

  const explanation = await explainWaterAnalysis(resolved);
  await logExplainInference(
    explanation.mode,
    { pondId, engine: resolved.analysis.engine },
    explanation
  );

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
  let body: Partial<ExplainWaterInput> | null = null;
  try {
    body = (await req.json()) as Partial<ExplainWaterInput>;
  } catch {
    body = null;
  }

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

  const explanation = await explainWaterAnalysis(input);
  await logExplainInference(
    explanation.mode,
    { pondId, engine: input.analysis.engine },
    explanation
  );

  return NextResponse.json({
    ok: true,
    pondId,
    explanation,
  });
}
