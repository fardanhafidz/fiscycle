import { NextResponse, type NextRequest } from 'next/server';
import {
  buildWaterAiRecommendations,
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

async function logAiInference(
  domain: string,
  mode: string,
  reqPayload: unknown,
  resPayload: unknown
) {
  try {
    if (!process.env.DATABASE_URL) return;
    const sql = getDb();
    await sql`
      INSERT INTO ai_inference_logs (domain, execution_mode, request_payload, response_payload)
      VALUES (${domain}, ${mode}, ${JSON.stringify(reqPayload)}::jsonb, ${JSON.stringify(resPayload)}::jsonb)
    `;
  } catch {
    // Non-blocking audit log
  }
}

function parseQueryNumber(url: URL, name: string): number | null {
  const raw = url.searchParams.get(name);
  if (raw === null || raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ pondId: string }> }
) {
  const { pondId } = await context.params;
  const poolRow = await getPoolById(pondId);

  if (!poolRow) {
    return NextResponse.json(
      { ok: false, error: `Kolam dengan ID '${pondId}' tidak ditemukan.` },
      { status: 404 }
    );
  }

  const basePond = mapPoolRowToPond(poolRow);
  const liveTelemetry = await getPoolTelemetry(poolRow);
  const pond = mergeTelemetryIntoPond(basePond, liveTelemetry);

  const url = new URL(req.url);
  const qPh = parseQueryNumber(url, 'ph');
  const qTemp = parseQueryNumber(url, 'temperatureC');
  const qTurb = parseQueryNumber(url, 'turbidityNtu');
  const qTds = parseQueryNumber(url, 'tdsPpm');

  const ph = qPh ?? pond.telemetry.ph ?? null;
  const temperatureC = qTemp ?? pond.telemetry.temperatureC ?? null;
  const turbidityNtu = qTurb ?? pond.telemetry.turbidityNtu ?? null;
  const tdsPpm = qTds ?? pond.telemetry.tdsPpm ?? null;
  const dissolvedOxygenMgL =
    parseQueryNumber(url, 'doMgL') ?? pond.telemetry.dissolvedOxygenMgL ?? null;

  const telemetry = {
    ...pond.telemetry,
    ph,
    temperatureC,
    turbidityNtu,
    tdsPpm,
    dissolvedOxygenMgL,
  };

  const nowMs = Date.now();
  const readings: NormalizedReading[] = [...(liveTelemetry.readings || [])].slice(-100);
  const liveLatest = readings[readings.length - 1] ?? null;

  const hasQueryOverride =
    (qPh !== null && qPh !== liveLatest?.ph) ||
    (qTemp !== null && qTemp !== liveLatest?.temperature) ||
    (qTurb !== null && qTurb !== liveLatest?.turbidity) ||
    (qTds !== null && qTds !== liveLatest?.tds);

  if (readings.length === 0) {
    if (
      ph !== null ||
      temperatureC !== null ||
      turbidityNtu !== null ||
      tdsPpm !== null
    ) {
      readings.push({
        poolId: pond.id,
        timestamp: new Date(nowMs).toISOString(),
        ph,
        temperature: temperatureC,
        turbidity: turbidityNtu,
        tds: tdsPpm,
      });
    }
  } else if (hasQueryOverride) {
    readings.push({
      poolId: pond.id,
      timestamp: new Date(nowMs).toISOString(),
      ph,
      temperature: temperatureC,
      turbidity: turbidityNtu,
      tds: tdsPpm,
    });
  }

  const waterV3Url = (process.env.FISCYCLE_WATER_V3_URL || '').replace(/\/+$/, '');
  const waterV3Token =
    process.env.FISCYCLE_WATER_V3_TOKEN || process.env.FISCYCLE_AI_TOKEN || '';
  const waterV3PoolId = process.env.FISCYCLE_WATER_V3_POOL_ID || 'catfish_control';

  const thresholds = resolveWaterThresholds(poolRow);
  const latestForParse = readings[readings.length - 1] ?? null;
  const upstreamPayload = buildWaterV3Payload(
    readings,
    waterV3PoolId,
    'shadow',
    nowMs
  );

  let analysis: WaterAiAnalysisResult | null = null;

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
      // Upstream water-ai-v3 unavailable -> fall back to local V3 engine
    }
  }

  if (!analysis) {
    analysis = computeLocalWaterV3(readings, poolRow, nowMs);
  }

  const recommendations = buildWaterAiRecommendations(analysis, pond.name);
  const mode =
    analysis.engine === 'LIVE_WATER_V3'
      ? ('LIVE_FASTAPI' as const)
      : ('DETERMINISTIC_FALLBACK' as const);

  const responseObj = {
    ok: true,
    mode,
    aiEngine: analysis.engine,
    releaseVersion: analysis.releaseVersion,
    pondId: pond.id,
    pondName: pond.name,
    species: pond.species,
    status: pond.status,
    telemetry,
    anomaly: analysis.anomaly,
    forecast: analysis.forecast,
    risk: analysis.risk,
    recommendations,
  };

  await logAiInference('water_v3_anomaly_risk', analysis.engine, upstreamPayload, responseObj);
  return NextResponse.json(responseObj);
}
