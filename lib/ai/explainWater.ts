import {
  PARAMETER_LABELS,
  RISK_HORIZONS,
  WATER_PARAMETERS,
  buildWaterAiRecommendations,
  type AnomalyStatus,
  type RiskLevel,
  type WaterAiAnalysisResult,
  type WaterForecastTarget,
  type WaterParameter,
  type WaterParameterThreshold,
} from '@/lib/ai/waterV3';

export type ExplainAiMode = 'LIVE_LLM' | 'DETERMINISTIC_XAI';

export type ExplainCacheStatus =
  | 'GENERATED_INITIAL'
  | 'REFRESHED_LABEL_CHANGE'
  | 'REFRESHED_DAILY_TTL'
  | 'REFRESHED_MANUAL'
  | 'CACHED_STABLE_24H'
  | 'COOLDOWN_ACTIVE';

export interface SensorInterpretationItem {
  parameter: WaterParameter;
  label: string;
  valueText: string;
  status: 'Aman' | 'Perhatian' | 'Kritis' | 'Tidak Tersedia';
  explanation: string;
}

export interface WaterAiExplanation {
  mode: ExplainAiMode;
  provider: string;
  modelName: string;
  headline: string;
  summary: string;
  dataInterpretation: SensorInterpretationItem[];
  modelInterpretation: {
    modelA: string;
    modelB: string;
    modelC: string;
  };
  priorityActions: string[];
  confidenceNote: string;
  generatedAt: string;
  cached?: boolean;
  cacheStatus?: ExplainCacheStatus;
  stateSignature?: string;
  cachedAt?: string;
  nextAutoRefreshAt?: string;
  cooldownRemainingSec?: number;
}

export interface ExplainWaterInput {
  pondName: string;
  species: string;
  cycleDay?: number | null;
  telemetry: {
    ph: number | null;
    temperatureC: number | null;
    turbidityNtu: number | null;
    tdsPpm: number | null;
    recordedAt?: string | null;
  };
  analysis: WaterAiAnalysisResult;
}

function formatParamReading(param: WaterParameter, value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'Belum tersedia';
  switch (param) {
    case 'ph':
      return `${value.toFixed(2)} pH`;
    case 'temperature':
      return `${value.toFixed(1)} °C`;
    case 'turbidity':
      return `${value.toFixed(1)} NTU`;
    case 'tds':
      return `${Math.round(value)} ppm`;
  }
}

function formatThresholdRange(
  param: WaterParameter,
  threshold: WaterParameterThreshold
): string {
  if (threshold.minimum !== null && threshold.maximum !== null) {
    return `${threshold.minimum}–${threshold.maximum} ${threshold.unit}`;
  }
  if (threshold.maximum !== null) {
    return `≤ ${threshold.maximum} ${threshold.unit}`;
  }
  if (threshold.minimum !== null) {
    return `≥ ${threshold.minimum} ${threshold.unit}`;
  }
  return PARAMETER_LABELS[param];
}

function mapSensorStatus(
  anomalyStatus: AnomalyStatus,
  value: number | null,
  riskLevel: RiskLevel | null
): SensorInterpretationItem['status'] {
  if (value === null || anomalyStatus === 'insufficient_data') {
    return 'Tidak Tersedia';
  }
  if (
    anomalyStatus === 'anomaly' ||
    anomalyStatus === 'invalid_data' ||
    riskLevel === 'high'
  ) {
    return 'Kritis';
  }
  if (anomalyStatus === 'warning' || riskLevel === 'moderate') {
    return 'Perhatian';
  }
  return 'Aman';
}

function riskLevelLabel(level: RiskLevel | null): string {
  if (level === 'high') return 'Tinggi';
  if (level === 'moderate') return 'Sedang';
  if (level === 'low') return 'Rendah';
  return 'Belum tersedia';
}

function describeSensorImpact(
  param: WaterParameter,
  value: number | null,
  status: SensorInterpretationItem['status'],
  threshold: WaterParameterThreshold,
  forecast120?: WaterForecastTarget
): string {
  const targetText = formatThresholdRange(param, threshold);
  if (value === null || status === 'Tidak Tersedia') {
    return `Sensor ${PARAMETER_LABELS[param]} belum mengirim data terbaru sehingga tidak dapat dievaluasi.`;
  }

  const predText =
    forecast120?.predictedValue != null
      ? ` Proyeksi +120 menit berada di ${formatParamReading(param, forecast120.predictedValue)}.`
      : '';

  switch (param) {
    case 'ph':
      if (threshold.minimum !== null && value < threshold.minimum) {
        return `pH (${value.toFixed(2)}) berada di bawah batas aman (${targetText}), berisiko memicu stres asam dan mengganggu metabolisme ikan.${predText}`;
      }
      if (threshold.maximum !== null && value > threshold.maximum) {
        return `pH (${value.toFixed(2)}) melebihi batas atas (${targetText}), yang meningkatkan toksisitas amonia tak terionisasi di kolam.${predText}`;
      }
      return `pH (${value.toFixed(2)}) berada di rentang aman (${targetText}), mendukung kestabilan fisiologis dan nafsu makan ikan.${predText}`;

    case 'temperature':
      if (threshold.minimum !== null && value < threshold.minimum) {
        return `Suhu air (${value.toFixed(1)} °C) lebih rendah dari rentang optimal (${targetText}), cenderung memperlambat pencernaan dan respon makan.${predText}`;
      }
      if (threshold.maximum !== null && value > threshold.maximum) {
        return `Suhu air (${value.toFixed(1)} °C) melebihi rentang nyaman (${targetText}), mempercepat metabolisme dan menurunkan kelarutan oksigen di air.${predText}`;
      }
      return `Suhu air (${value.toFixed(1)} °C) berada pada rentang optimal budidaya (${targetText}) sehingga metabolisme ikan tetap terjaga.${predText}`;

    case 'turbidity':
      if (threshold.maximum !== null && value > threshold.maximum) {
        return `Kekeruhan (${value.toFixed(1)} NTU) melampaui ambang riset (${targetText}), menandakan akumulasi partikel tersuspensi atau sisa pakan yang perlu dikurangi.${predText}`;
      }
      if (status === 'Perhatian') {
        return `Kekeruhan (${value.toFixed(1)} NTU) mulai mendekati batas (${targetText}). Pantau sisa pakan agar tidak memicu penurunan kejernihan air.${predText}`;
      }
      return `Kekeruhan (${value.toFixed(1)} NTU) masih terkendali di bawah ambang (${targetText}), menandakan partikel organik tersuspensi dalam batas wajar.${predText}`;

    case 'tds':
      if (threshold.maximum !== null && value > threshold.maximum) {
        return `TDS (${Math.round(value)} ppm) melewati ambang (${targetText}), mengindikasikan akumulasi padatan terlarut atau mineral yang tinggi sehingga perlu pergantian air parsial.${predText}`;
      }
      if (status === 'Perhatian') {
        return `TDS (${Math.round(value)} ppm) mendekati batas riset (${targetText}). Cek akumulasi sisa metabolit dan jadwal sirkulasi air.${predText}`;
      }
      return `TDS (${Math.round(value)} ppm) berada di bawah batas (${targetText}), menunjukkan konsentrasi zat terlarut masih aman untuk budidaya.${predText}`;
  }
}

export function buildDeterministicWaterExplanation(
  input: ExplainWaterInput
): WaterAiExplanation {
  const { pondName, species, cycleDay, telemetry, analysis } = input;
  const nowIso = new Date().toISOString();

  const rawMap: Record<WaterParameter, number | null> = {
    ph: telemetry.ph,
    temperature: telemetry.temperatureC,
    turbidity: telemetry.turbidityNtu,
    tds: telemetry.tdsPpm,
  };

  const overall30 = analysis.risk.overallByHorizon[30];
  const overall60 = analysis.risk.overallByHorizon[60];
  const overall120 = analysis.risk.overallByHorizon[120];
  const topParam = overall120.highestContributingParameter ?? overall30.highestContributingParameter;

  const dataInterpretation: SensorInterpretationItem[] = WATER_PARAMETERS.map((param) => {
    const val = analysis.anomaly.parameters[param]?.value ?? rawMap[param];
    const anomStatus = analysis.anomaly.parameters[param]?.status ?? 'insufficient_data';
    const paramRisk = analysis.risk.byParameter[param]?.[120]?.riskLevel ?? null;
    const status = mapSensorStatus(anomStatus, val, paramRisk);
    const threshold = analysis.risk.thresholds[param];
    const f120 = analysis.forecast?.byParameter?.[param]?.[120];
    return {
      parameter: param,
      label: PARAMETER_LABELS[param],
      valueText: formatParamReading(param, val),
      status,
      explanation: describeSensorImpact(param, val, status, threshold, f120),
    };
  });

  const anomStatus = analysis.anomaly.status;
  let headline = `${pondName} dalam kondisi stabil dan aman`;
  if (anomStatus === 'insufficient_data') {
    headline = `Data sensor ${pondName} belum mencukupi untuk evaluasi penuh`;
  } else if (anomStatus === 'anomaly' || overall120.riskLevel === 'high') {
    headline = `Perhatian segera: risiko tinggi pada ${
      topParam ? PARAMETER_LABELS[topParam] : 'kualitas air'
    } di ${pondName}`;
  } else if (anomStatus === 'warning' || overall120.riskLevel === 'moderate') {
    headline = `Waspada tren ${
      topParam ? PARAMETER_LABELS[topParam] : 'parameter air'
    } pada ${pondName}`;
  }

  const dayText = cycleDay ? ` (hari budidaya ke-${cycleDay})` : '';
  const score120 =
    overall120.riskScore !== null ? `${Math.round(overall120.riskScore)}/100` : '—';
  const summary =
    anomStatus === 'insufficient_data'
      ? `Sistem belum menerima cukup data terbaru dari sensor ${pondName} (${species}${dayText}). Pastikan perangkat IoT aktif agar Model A, B, dan C dapat menilai kondisi air secara akurat.`
      : `Evaluasi gabungan Model A, B, dan C pada ${pondName} (${species}${dayText}) menunjukkan status anomali "${anomStatus}" dengan indikator risiko +120 menit sebesar ${score120} (${riskLevelLabel(
          overall120.riskLevel
        )}). Kontributor utama saat ini berasal dari ${
          topParam ? PARAMETER_LABELS[topParam] : 'keseluruhan parameter stabil'
        }.`;

  const ifScoreText =
    analysis.anomaly.isolationForestScore !== null
      ? ` Skor deviasi Isolation Forest tercatat ${analysis.anomaly.isolationForestScore.toFixed(3)}.`
      : '';
  const issueText =
    analysis.anomaly.activeIssues.length > 0
      ? ` Isu terdeteksi: ${analysis.anomaly.activeIssues.join('; ')}.`
      : ' Tidak ada pelanggaran aturan sensor atau lonjakan mendadak yang terkonfirmasi.';
  const modelA = `Model A (${analysis.anomaly.method}) mengevaluasi ${analysis.anomaly.historyAvailable} pembacaan dengan kualitas data ${analysis.anomaly.dataQuality} dan menghasilkan status "${anomStatus}".${ifScoreText}${issueText}`;

  const forecastParts = WATER_PARAMETERS.map((param) => {
    const f30 = analysis.forecast?.byParameter?.[param]?.[30];
    const f120 = analysis.forecast?.byParameter?.[param]?.[120];
    if (!f120 || f120.predictedValue === null) return null;
    const p30 = f30?.predictedValue != null ? formatParamReading(param, f30.predictedValue) : '—';
    const p120 = formatParamReading(param, f120.predictedValue);
    return `${PARAMETER_LABELS[param]} (${p30} di +30m → ${p120} di +120m)`;
  }).filter((x): x is string => Boolean(x));

  const sampleMethod =
    analysis.forecast?.byParameter?.ph?.[30]?.method || 'selected_statistical';
  const modelB =
    forecastParts.length > 0
      ? `Model B (${sampleMethod}) memproyeksikan trajektori 30–120 menit ke depan: ${forecastParts.join(
          ', '
        )}.`
      : 'Model B belum memiliki cukup titik riwayat valid untuk memproyeksikan perubahan nilai sensor 30–120 menit ke depan.';

  const s30 = overall30.riskScore != null ? Math.round(overall30.riskScore) : '—';
  const s60 = overall60.riskScore != null ? Math.round(overall60.riskScore) : '—';
  const s120 = overall120.riskScore != null ? Math.round(overall120.riskScore) : '—';
  const modelC = `Model C (${overall120.method ?? 'heuristic'}) menghitung indikator kedekatan ambang riset (skala 0–100, bukan angka mortalitas): +30m = ${s30}, +60m = ${s60}, +120m = ${s120} (${riskLevelLabel(
    overall120.riskLevel
  )}), dengan kontributor tertinggi ${
    topParam ? PARAMETER_LABELS[topParam] : 'tidak ada parameter dominan'
  }.`;

  const recs = buildWaterAiRecommendations(analysis, pondName);
  const priorityActions = recs.map((r) => `${r.title}: ${r.action}`).slice(0, 4);

  const engineLabel =
    analysis.engine === 'LIVE_WATER_V3'
      ? `Live Water AI (${analysis.releaseVersion})`
      : `Local V3 Engine (${analysis.releaseVersion})`;
  const staleNote = analysis.anomaly.isStale
    ? ' Telemetry terakhir berusia >10 menit sehingga memakai pembacaan paling akhir.'
    : '';
  const confidenceNote = `Dihasilkan oleh ${engineLabel} • Kualitas data ${analysis.anomaly.dataQuality} dari 4 sensor nyata (pH, Suhu, Kekeruhan, TDS); sensor DO dan Amonia belum terpasang pada perangkat kolam ini.${staleNote}`;

  return {
    mode: 'DETERMINISTIC_XAI',
    provider: 'Deterministic XAI',
    modelName: analysis.releaseVersion,
    headline,
    summary,
    dataInterpretation,
    modelInterpretation: {
      modelA,
      modelB,
      modelC,
    },
    priorityActions,
    confidenceNote,
    generatedAt: nowIso,
  };
}

function buildCompactAiFacts(input: ExplainWaterInput) {
  const { pondName, species, cycleDay, telemetry, analysis } = input;
  const forecastSummary = Object.fromEntries(
    WATER_PARAMETERS.map((param) => [
      param,
      Object.fromEntries(
        RISK_HORIZONS.map((h) => {
          const item = analysis.forecast?.byParameter?.[param]?.[h];
          return [
            `${h}m`,
            item
              ? {
                  current: item.currentValue,
                  predicted: item.predictedValue,
                  delta: item.expectedChange,
                  method: item.method,
                  kind: item.forecastKind,
                }
              : null,
          ];
        })
      ),
    ])
  );

  return {
    pondName,
    species,
    cycleDay: cycleDay ?? null,
    engine: analysis.engine,
    releaseVersion: analysis.releaseVersion,
    observedAt: analysis.observedAt,
    dataQuality: analysis.anomaly.dataQuality,
    isStale: analysis.anomaly.isStale,
    historyAvailable: analysis.anomaly.historyAvailable,
    sensorsMeasured: {
      ph: telemetry.ph,
      temperatureC: telemetry.temperatureC,
      turbidityNtu: telemetry.turbidityNtu,
      tdsPpm: telemetry.tdsPpm,
    },
    sensorsNotInstalled: ['dissolvedOxygenMgL (DO)', 'ammoniaMgL (NH3)'],
    thresholds: analysis.risk.thresholds,
    modelA_anomaly: {
      status: analysis.anomaly.status,
      severity: analysis.anomaly.severity,
      method: analysis.anomaly.method,
      isolationForestScore: analysis.anomaly.isolationForestScore,
      activeIssues: analysis.anomaly.activeIssues,
      parameters: Object.fromEntries(
        WATER_PARAMETERS.map((p) => [
          p,
          {
            value: analysis.anomaly.parameters[p]?.value ?? null,
            status: analysis.anomaly.parameters[p]?.status ?? 'insufficient_data',
            reasonCodes: analysis.anomaly.parameters[p]?.reasonCodes ?? [],
          },
        ])
      ),
    },
    modelB_forecast: forecastSummary,
    modelC_risk: {
      policyVersion: analysis.risk.policyVersion,
      overallByHorizon: Object.fromEntries(
        RISK_HORIZONS.map((h) => {
          const target = analysis.risk.overallByHorizon[h];
          return [
            `${h}m`,
            {
              riskScore: target.riskScore,
              riskLevel: target.riskLevel,
              highestContributingParameter: target.highestContributingParameter,
              activeViolation: target.activeViolation,
              observedOutside: target.observedOutside,
              reasonCodes: target.reasonCodes,
            },
          ];
        })
      ),
    },
  };
}

const SYSTEM_PROMPT = `Kamu adalah asisten Explainable AI akuakultur untuk platform Fiscycle.
Tugasmu menjelaskan secara jujur, ringkas, dan operasional dalam Bahasa Indonesia:
1) arti angka pembacaan 4 sensor nyata kolam (pH, Suhu, Kekeruhan NTU, TDS ppm), dan
2) hasil analisis 3 model AI Fiscycle (Model A Anomali, Model B Prakiraan +30/+60/+120 menit, Model C Indikator Risiko 0-100).

ATURAN KETAT ANTI-HALUSINASI:
- DILARANG mengarang atau menyebut nilai sensor DO (oksigen terlarut) maupun Amonia/NH3 karena sensor tersebut belum terpasang.
- Gunakan HANYA angka dan status yang ada di payload JSON input.
- Jelaskan bahwa skor risiko Model C (0-100) adalah indikator kedekatan/pelanggaran ambang riset air, BUKAN persentase kematian ikan.
- Kembalikan JSON valid sesuai skema berikut tanpa teks lain di luar JSON:
{
  "headline": "kalimat ringkas kondisi kolam (maks 12 kata)",
  "summary": "2-3 kalimat rangkuman kondisi data sensor dan hasil 3 model AI",
  "sensorExplanations": {
    "ph": "1-2 kalimat interpretasi pH terhadap ambang dan dampaknya bagi ikan",
    "temperature": "1-2 kalimat interpretasi suhu air",
    "turbidity": "1-2 kalimat interpretasi kekeruhan NTU",
    "tds": "1-2 kalimat interpretasi TDS ppm"
  },
  "modelInterpretation": {
    "modelA": "1-2 kalimat interpretasi hasil deteksi anomali Model A",
    "modelB": "1-2 kalimat interpretasi hasil prakiraan +30/+60/+120 menit Model B",
    "modelC": "1-2 kalimat interpretasi skor risiko Model C & kontributor utamanya"
  },
  "priorityActions": ["maksimal 3 langkah tindakan praktis untuk petambak"],
  "confidenceNote": "1 kalimat catatan reliabilitas berdasarkan engine, jumlah histori, dan fakta bahwa hanya 4 sensor aktif"
}`;

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function nonEmptyStr(v: unknown, fallback: string): string {
  return typeof v === 'string' && v.trim().length > 0 ? v.trim() : fallback;
}

function parseLlmJsonIntoExplanation(
  rawText: string,
  provider: string,
  modelName: string,
  fallback: WaterAiExplanation
): WaterAiExplanation | null {
  try {
    const parsed = JSON.parse(stripCodeFences(rawText)) as unknown;
    const obj = asRecord(parsed);
    if (!obj) return null;

    const sensorExpObj = asRecord(obj.sensorExplanations);
    const modelObj = asRecord(obj.modelInterpretation);

    const dataInterpretation = fallback.dataInterpretation.map((item) => ({
      ...item,
      explanation: nonEmptyStr(sensorExpObj?.[item.parameter], item.explanation),
    }));

    const actionsRaw = Array.isArray(obj.priorityActions)
      ? obj.priorityActions
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .map((x) => x.trim())
          .slice(0, 4)
      : [];

    return {
      mode: 'LIVE_LLM',
      provider,
      modelName,
      headline: nonEmptyStr(obj.headline, fallback.headline),
      summary: nonEmptyStr(obj.summary, fallback.summary),
      dataInterpretation,
      modelInterpretation: {
        modelA: nonEmptyStr(modelObj?.modelA, fallback.modelInterpretation.modelA),
        modelB: nonEmptyStr(modelObj?.modelB, fallback.modelInterpretation.modelB),
        modelC: nonEmptyStr(modelObj?.modelC, fallback.modelInterpretation.modelC),
      },
      priorityActions: actionsRaw.length > 0 ? actionsRaw : fallback.priorityActions,
      confidenceNote: nonEmptyStr(obj.confidenceNote, fallback.confidenceNote),
      generatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function callGemini(
  factsJson: string,
  fallback: WaterAiExplanation
): Promise<WaterAiExplanation | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Analisis payload telemetri dan keluaran model berikut menjadi JSON Explainable AI:\n${factsJson}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) return null;

  return parseLlmJsonIntoExplanation(text, 'Gemini', model, fallback);
}

async function callAzureOpenAI(
  factsJson: string,
  fallback: WaterAiExplanation
): Promise<WaterAiExplanation | null> {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim().replace(/\/+$/, '');
  const apiKey = process.env.AZURE_OPENAI_API_KEY?.trim();
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT?.trim();
  if (!endpoint || !apiKey || !deployment) return null;

  const apiVersion = (process.env.AZURE_OPENAI_API_VERSION || '2024-10-21').trim();
  const url = `${endpoint}/openai/deployments/${encodeURIComponent(
    deployment
  )}/chat/completions?api-version=${encodeURIComponent(apiVersion)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Analisis payload telemetri dan keluaran model berikut menjadi JSON Explainable AI:\n${factsJson}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) return null;

  return parseLlmJsonIntoExplanation(text, 'Azure OpenAI', deployment, fallback);
}

async function callOpenAiCompatible(
  factsJson: string,
  fallback: WaterAiExplanation
): Promise<WaterAiExplanation | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1')
    .trim()
    .replace(/\/+$/, '');
  const model = (process.env.OPENAI_MODEL || 'gpt-4o-mini').trim();
  const providerLabel = baseUrl.includes('groq.com')
    ? 'Groq'
    : baseUrl.includes('openrouter.ai')
    ? 'OpenRouter'
    : baseUrl.includes('ai-gateway.vercel.sh')
    ? 'Vercel AI Gateway'
    : 'OpenAI';

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Analisis payload telemetri dan keluaran model berikut menjadi JSON Explainable AI:\n${factsJson}`,
        },
      ],
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  const text = data.choices?.[0]?.message?.content;
  if (!text) return null;

  return parseLlmJsonIntoExplanation(text, providerLabel, model, fallback);
}

export function computeWaterExplainSignature(input: ExplainWaterInput): string {
  const { telemetry, analysis } = input;
  const rawMap: Record<WaterParameter, number | null> = {
    ph: telemetry.ph,
    temperature: telemetry.temperatureC,
    turbidity: telemetry.turbidityNtu,
    tds: telemetry.tdsPpm,
  };

  const paramStates = WATER_PARAMETERS.map((param) => {
    const val = analysis.anomaly.parameters[param]?.value ?? rawMap[param];
    const anomStatus = analysis.anomaly.parameters[param]?.status ?? 'insufficient_data';
    const paramRisk = analysis.risk.byParameter[param]?.[120]?.riskLevel ?? null;
    const status = mapSensorStatus(anomStatus, val, paramRisk);
    return `${param}:${anomStatus}:${status}`;
  });

  const horizonStates = RISK_HORIZONS.map((h) => {
    const target = analysis.risk.overallByHorizon[h];
    return `${h}:${target?.riskLevel ?? 'none'}:${target?.activeViolation ? 1 : 0}:${
      target?.highestContributingParameter ?? 'none'
    }`;
  });

  return [
    `eng:${analysis.engine}`,
    `dq:${analysis.anomaly.dataQuality}`,
    `anom:${analysis.anomaly.status}`,
    ...horizonStates,
    ...paramStates,
  ].join('|');
}

export function hydrateCachedExplanationValues(
  cached: WaterAiExplanation,
  input: ExplainWaterInput
): WaterAiExplanation {
  const rawMap: Record<WaterParameter, number | null> = {
    ph: input.telemetry.ph,
    temperature: input.telemetry.temperatureC,
    turbidity: input.telemetry.turbidityNtu,
    tds: input.telemetry.tdsPpm,
  };

  const dataInterpretation = cached.dataInterpretation.map((item) => {
    const val =
      input.analysis.anomaly.parameters[item.parameter]?.value ??
      rawMap[item.parameter] ??
      null;
    const anomStatus =
      input.analysis.anomaly.parameters[item.parameter]?.status ?? 'insufficient_data';
    const paramRisk =
      input.analysis.risk.byParameter[item.parameter]?.[120]?.riskLevel ?? null;

    return {
      ...item,
      valueText: formatParamReading(item.parameter, val),
      status: mapSensorStatus(anomStatus, val, paramRisk),
    };
  });

  return {
    ...cached,
    dataInterpretation,
  };
}

export async function explainWaterAnalysis(
  input: ExplainWaterInput
): Promise<WaterAiExplanation> {
  const fallback = buildDeterministicWaterExplanation(input);
  const factsJson = JSON.stringify(buildCompactAiFacts(input));

  const providers = [callGemini, callAzureOpenAI, callOpenAiCompatible];
  for (const runProvider of providers) {
    try {
      const liveResult = await runProvider(factsJson, fallback);
      if (liveResult) return liveResult;
    } catch {
      // Try next configured provider or fall back cleanly
    }
  }

  return fallback;
}
