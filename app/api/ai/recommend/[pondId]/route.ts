import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { mapPoolRowToPond } from '@/lib/server/mappers';
import { getPoolById } from '@/lib/server/pools/registry';
import { getPoolTelemetry } from '@/lib/server/pools/service';
import { mergeTelemetryIntoPond } from '@/lib/sensorPonds';

const AI_URL = process.env.FISCYCLE_AI_URL || 'http://127.0.0.1:8000';
const AI_TOKEN = process.env.FISCYCLE_AI_TOKEN || '';

function toNaiveWibIso(date = new Date()): string {
  const wibMs = date.getTime() + 7 * 60 * 60 * 1000;
  return new Date(wibMs).toISOString().slice(0, 19);
}

async function logAiInference(domain: string, mode: string, reqPayload: unknown, resPayload: unknown) {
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
  const parseParam = (name: string, fallback: number | null) => {
    const raw = url.searchParams.get(name);
    if (raw === null || raw === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  };

  const ph = parseParam('ph', pond.telemetry.ph);
  const temperatureC = parseParam('temperatureC', pond.telemetry.temperatureC);
  const turbidityNtu = parseParam('turbidityNtu', pond.telemetry.turbidityNtu);
  const dissolvedOxygenMgL = parseParam('doMgL', pond.telemetry.dissolvedOxygenMgL);

  const telemetry = {
    ...pond.telemetry,
    ph,
    temperatureC,
    turbidityNtu,
    dissolvedOxygenMgL,
  };

  const phBase = ph ?? 7.2;
  const tempBase = temperatureC ?? 28.5;
  const ntuBase = turbidityNtu ?? 5.0;

  const fallbackForecasts = [
    {
      horizon_minutes: 30,
      ph: Number((phBase - 0.02).toFixed(2)),
      temperature_c: Number((tempBase + 0.1).toFixed(1)),
      turbidity_ntu: Number((ntuBase + 0.3).toFixed(1)),
    },
    {
      horizon_minutes: 60,
      ph: Number((phBase - 0.04).toFixed(2)),
      temperature_c: Number((tempBase + 0.2).toFixed(1)),
      turbidity_ntu: Number((ntuBase + 0.6).toFixed(1)),
    },
    {
      horizon_minutes: 120,
      ph: Number((phBase - 0.06).toFixed(2)),
      temperature_c: Number((tempBase + 0.3).toFixed(1)),
      turbidity_ntu: Number((ntuBase + 1.0).toFixed(1)),
    },
  ];

  // Build strict AnalyzeRequest matching fiscycle-model-ai schema
  const nowWib = toNaiveWibIso();
  const validReadings = (liveTelemetry.readings || [])
    .slice(-12)
    .filter((r) => r.timestamp !== null)
    .map((r) => ({
      timestamp: toNaiveWibIso(new Date(r.timestamp!)),
      ph: r.ph,
      temperature_c: r.temperature,
      turbidity_ntu: r.turbidity,
      pond_id: pond.id,
    }));

  if (validReadings.length === 0) {
    validReadings.push({
      timestamp: nowWib,
      ph: phBase,
      temperature_c: tempBase,
      turbidity_ntu: ntuBase,
      pond_id: pond.id,
    });
  }

  const analyzePayload = {
    pond_id: pond.id,
    mode: 'historical_replay' as const,
    current_timestamp: validReadings[validReadings.length - 1].timestamp,
    readings: validReadings,
  };

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (AI_TOKEN) headers.Authorization = `Bearer ${AI_TOKEN}`;

    const upstreamRes = await fetch(`${AI_URL}/water-quality/analyze`, {
      method: 'POST',
      headers,
      body: JSON.stringify(analyzePayload),
      signal: AbortSignal.timeout(2500),
    });

    if (upstreamRes.ok) {
      const data = await upstreamRes.json();
      const responseObj = {
        ok: true,
        mode: 'LIVE_FASTAPI' as const,
        pondId: pond.id,
        pondName: pond.name,
        species: pond.species,
        status: pond.status,
        telemetry,
        forecasts: data.predictions ?? fallbackForecasts,
        waterDss: data.decision_support ?? null,
        recommendations:
          data.decision_support?.recommendations?.length > 0
            ? data.decision_support.recommendations.map((rec: string, idx: number) => ({
                title: idx === 0 ? 'Rekomendasi Model Air A/B/C' : `Tindakan Lanjutan #${idx + 1}`,
                action: rec,
                severity: pond.status === 'Kritis' ? 'Kritis' : 'Perhatian',
              }))
            : [
                {
                  title: 'Prediksi Kualitas Air 30/60/120m',
                  action:
                    'Parameter pH, Suhu, TDS, dan Kekeruhan dipantau berkala oleh Model Air A/B/C.',
                  severity: 'Informasi',
                },
              ],
      };
      await logAiInference('water_analyze', 'LIVE_FASTAPI', analyzePayload, responseObj);
      return NextResponse.json(responseObj);
    }
  } catch {
    // Upstream FastAPI offline -> deterministic fallback
  }

  const issues = liveTelemetry.issues ?? [];
  const recommendations =
    issues.length > 0
      ? [
          {
            title: `Perhatian: ${issues.join(', ')}`,
            action: `Lakukan pengecekan fisik pada ${pond.name} (${issues.join(', ')} melewati ambang batas). Sensor DO & Amonia belum tersedia pada node ini.`,
            severity: pond.status === 'Kritis' ? 'Kritis' : 'Perhatian',
          },
        ]
      : [
          {
            title: 'Parameter Sensor Terpantau Stabil',
            action:
              'pH, suhu, TDS, dan kekeruhan berada dalam rentang aman. Pertahankan jadwal pakan harian (DO & Amonia: sensor belum tersedia).',
            severity: 'Informasi',
          },
        ];

  const fallbackResponse = {
    ok: true,
    mode: 'DETERMINISTIC_FALLBACK' as const,
    pondId: pond.id,
    pondName: pond.name,
    species: pond.species,
    status: pond.status,
    activeInsight: pond.activeInsight ?? null,
    telemetry,
    harvest: pond.harvest,
    feed: pond.feed,
    forecasts: fallbackForecasts,
    recommendations,
  };
  await logAiInference('water_analyze', 'DETERMINISTIC_FALLBACK', analyzePayload, fallbackResponse);
  return NextResponse.json(fallbackResponse);
}
