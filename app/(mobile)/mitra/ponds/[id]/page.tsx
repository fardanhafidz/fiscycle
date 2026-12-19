'use client';

export const dynamic = 'force-dynamic';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Cpu,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatDateId, formatReading, formatWeightKg } from '@/lib/format';
import {
  fetchPondRangeReadings,
  bucketReadingsForChart,
  getMetricValue,
  type ChartTimeRange,
  type ChartMetricKey,
} from '@/lib/sensorRange';
import {
  PARAMETER_LABELS,
  RISK_HORIZONS,
  WATER_PARAMETERS,
  type AnomalyStatus,
  type RiskHorizon,
  type RiskLevel,
  type WaterAiAnalysisResult,
  type WaterAiEngine,
  type WaterAnomalyReport,
  type WaterForecastReport,
  type WaterRiskReport,
} from '@/lib/ai/waterV3';
import type {
  SensorInterpretationItem,
  WaterAiExplanation,
} from '@/lib/ai/explainWater';
import type { CycleStage, FishSpecies, PondStatus } from '@/lib/types';
import type { NormalizedReading } from '@/lib/types/pools';

type DetailTab = 'air' | 'ai' | 'info';

const METRIC_CONFIG: {
  key: ChartMetricKey;
  label: string;
  decimals: number;
  unit: string;
  minBound: number;
  maxBound: number;
}[] = [
  { key: 'ph', label: 'pH', decimals: 2, unit: '', minBound: 5.5, maxBound: 9.0 },
  {
    key: 'temperatureC',
    label: 'Suhu',
    decimals: 1,
    unit: '°C',
    minBound: 22,
    maxBound: 34,
  },
  {
    key: 'turbidityNtu',
    label: 'NTU',
    decimals: 1,
    unit: ' NTU',
    minBound: 0,
    maxBound: 20,
  },
  {
    key: 'tdsPpm',
    label: 'TDS',
    decimals: 0,
    unit: ' ppm',
    minBound: 0,
    maxBound: 600,
  },
];

const ANOMALY_BADGE: Record<AnomalyStatus, { label: string; cls: string }> = {
  normal: { label: 'Normal', cls: 'bg-[#e6f7f4] text-[#0d9488]' },
  warning: { label: 'Perhatian', cls: 'bg-[#fef3c7] text-[#d97706]' },
  anomaly: { label: 'Anomali', cls: 'bg-[#fee2e2] text-[#dc2626]' },
  invalid_data: { label: 'Tidak Valid', cls: 'bg-[#fee2e2] text-[#dc2626]' },
  insufficient_data: { label: 'Data Kurang', cls: 'bg-[#f1f5f9] text-[#64748b]' },
};

const RISK_STYLE: Record<
  RiskLevel,
  { label: string; pill: string; bar: string }
> = {
  low: {
    label: 'Rendah',
    pill: 'bg-[#e6f7f4] text-[#0d9488]',
    bar: 'bg-[#0d9488]',
  },
  moderate: {
    label: 'Sedang',
    pill: 'bg-[#fef3c7] text-[#d97706]',
    bar: 'bg-[#d97706]',
  },
  high: {
    label: 'Tinggi',
    pill: 'bg-[#fee2e2] text-[#dc2626]',
    bar: 'bg-[#dc2626]',
  },
};

const XAI_STATUS_STYLE: Record<
  SensorInterpretationItem['status'],
  string
> = {
  Aman: 'bg-[#e6f7f4] text-[#0d9488]',
  Perhatian: 'bg-[#fef3c7] text-[#d97706]',
  Kritis: 'bg-[#fee2e2] text-[#dc2626]',
  'Tidak Tersedia': 'bg-[#f1f5f9] text-[#64748b]',
};

function clampPct(val: number, min: number, max: number): number {
  if (max <= min) return 50;
  return Math.max(4, Math.min(92, ((val - min) / (max - min)) * 100));
}

function statusPillStyle(status: PondStatus) {
  if (status === 'Kritis') {
    return { bg: 'bg-[#fee2e2]', border: 'border-[#dc2626]', dot: 'bg-[#dc2626]' };
  }
  if (status === 'Perhatian') {
    return { bg: 'bg-[#fef3c7]', border: 'border-[#d97706]', dot: 'bg-[#d97706]' };
  }
  return { bg: 'bg-[#e6f7f4]', border: 'border-[#0d9488]', dot: 'bg-[#0d9488]' };
}

function PondDetailContent() {
  const params = useParams<{ id: string }>();
  const pondId = params?.id || '';

  const farm = useMitraStore((s) => s.farm);
  const ponds = useMitraStore((s) => s.ponds);
  const devices = useMitraStore((s) => s.devices);
  const resolvePondAlert = useMitraStore((s) => s.resolvePondAlert);
  const updatePond = useMitraStore((s) => s.updatePond);

  const pond = useMemo(
    () => ponds.find((p) => p.id === pondId) ?? null,
    [ponds, pondId]
  );

  const [activeTab, setActiveTab] = useState<DetailTab>('air');
  const [chartRange, setChartRange] = useState<ChartTimeRange>('1d');
  const [chartMetric, setChartMetric] = useState<ChartMetricKey>('ph');
  const [rangedReadings, setRangedReadings] = useState<NormalizedReading[] | null>(
    null
  );
  const [loadingChart, setLoadingChart] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiEngine, setAiEngine] = useState<WaterAiEngine | null>(null);
  const [aiAnomaly, setAiAnomaly] = useState<WaterAnomalyReport | null>(null);
  const [aiForecast, setAiForecast] = useState<WaterForecastReport | null>(null);
  const [aiRisk, setAiRisk] = useState<WaterRiskReport | null>(null);
  const [aiRecommendations, setAiRecommendations] = useState<
    Array<{ title: string; action: string; severity: string }>
  >([]);
  const [aiReleaseVersion, setAiReleaseVersion] = useState<string>('3.0.0-final');
  const [xaiLoading, setXaiLoading] = useState(false);
  const [xaiError, setXaiError] = useState<string | null>(null);
  const [xaiData, setXaiData] = useState<WaterAiExplanation | null>(null);
  const [selectedHorizon, setSelectedHorizon] = useState<RiskHorizon>(30);
  const [isResolving, setIsResolving] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSpecies, setEditSpecies] = useState<FishSpecies>('Lele');
  const [editArea, setEditArea] = useState('');
  const [editPop, setEditPop] = useState('');
  const [editStage, setEditStage] = useState<CycleStage>('Pertumbuhan');

  const pondRecordedAt = pond?.telemetry.recordedAt ?? null;
  const pondSensorReadings = pond?.sensor?.readings;
  const pondPh = pond?.telemetry.ph ?? null;
  const pondTemp = pond?.telemetry.temperatureC ?? null;
  const pondNtu = pond?.telemetry.turbidityNtu ?? null;
  const pondTds = pond?.telemetry.tdsPpm ?? null;
  const pondDo = pond?.telemetry.dissolvedOxygenMgL ?? null;

  useEffect(() => {
    if (!pondId) return;
    const controller = new AbortController();

    (async () => {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoadingChart(true);
      try {
        const rows = await fetchPondRangeReadings(
          pondId,
          chartRange,
          pondRecordedAt,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setRangedReadings(rows);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setRangedReadings(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingChart(false);
        }
      }
    })();

    return () => controller.abort();
  }, [pondId, pondRecordedAt, chartRange]);

  const fetchXaiExplanation = async (
    payload: {
      pondName: string;
      species: string;
      cycleDay: number | null;
      telemetry: {
        ph: number | null;
        temperatureC: number | null;
        turbidityNtu: number | null;
        tdsPpm: number | null;
        recordedAt: string | null;
      };
      analysis: WaterAiAnalysisResult;
      force?: boolean;
    },
    signal?: AbortSignal
  ) => {
    if (!pondId || signal?.aborted) return;
    setXaiLoading(true);
    setXaiError(null);
    try {
      const res = await fetch(`/api/ai/explain/${pondId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as {
        ok?: boolean;
        explanation?: WaterAiExplanation;
      };
      if (!signal?.aborted && json.explanation) {
        setXaiData(json.explanation);
        if (payload.force) {
          if (
            json.explanation.cacheStatus === 'COOLDOWN_ACTIVE' &&
            json.explanation.cooldownRemainingSec
          ) {
            toast.info(
              `Analisis masih segar. Bisa diperbarui lagi dalam ${json.explanation.cooldownRemainingSec} detik.`
            );
          } else if (json.explanation.cached === false) {
            toast.success('Interpretasi AI diperbarui.');
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (!signal?.aborted) {
        setXaiError('Gagal memuat interpretasi Explainable AI.');
      }
    } finally {
      if (!signal?.aborted) setXaiLoading(false);
    }
  };

  const loadAiDiagnostics = async (signal?: AbortSignal) => {
    if (!pondId || signal?.aborted) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const q = new URLSearchParams();
      if (pondPh != null) q.set('ph', String(pondPh));
      if (pondTemp != null) q.set('temperatureC', String(pondTemp));
      if (pondNtu != null) q.set('turbidityNtu', String(pondNtu));
      if (pondTds != null) q.set('tdsPpm', String(pondTds));
      if (pondDo != null) q.set('doMgL', String(pondDo));

      const qs = q.toString();
      const res = await fetch(
        `/api/ai/recommend/${pondId}${qs ? `?${qs}` : ''}`,
        { signal }
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (signal?.aborted) return;

      setAiEngine(data.aiEngine ?? null);
      setAiReleaseVersion(data.releaseVersion ?? '3.0.0-final');
      setAiAnomaly(data.anomaly ?? null);
      setAiForecast(data.forecast ?? null);
      setAiRisk(data.risk ?? null);
      setAiRecommendations(
        Array.isArray(data.recommendations) ? data.recommendations : []
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setAiError('Gagal memuat analisis AI kualitas air.');
    } finally {
      if (!signal?.aborted) setAiLoading(false);
    }
  };

  useEffect(() => {
    if (!pondId) return;
    const controller = new AbortController();
    Promise.resolve().then(() => loadAiDiagnostics(controller.signal));
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pondId, pondRecordedAt, pondPh, pondTemp, pondNtu, pondTds]);

  const aiAnomalyStatus = aiAnomaly?.status ?? null;
  const aiRisk120Level = aiRisk?.overallByHorizon[120]?.riskLevel ?? null;
  const aiAnomalyTimestamp = aiAnomaly?.latestTimestamp ?? null;

  useEffect(() => {
    if (activeTab !== 'ai' || !pondId || !aiAnomaly || !aiRisk || !aiForecast) {
      return;
    }
    const controller = new AbortController();
    Promise.resolve().then(() =>
      fetchXaiExplanation(
        {
          pondName: pond?.name ?? 'Kolam',
          species: pond?.species ?? 'Lele',
          cycleDay: pond?.cycleDay ?? null,
          telemetry: {
            ph: pondPh,
            temperatureC: pondTemp,
            turbidityNtu: pondNtu,
            tdsPpm: pondTds,
            recordedAt: aiAnomalyTimestamp ?? pondRecordedAt,
          },
          analysis: {
            engine: aiEngine ?? 'LOCAL_V3_ENGINE',
            releaseVersion: aiReleaseVersion,
            observedAt: aiAnomalyTimestamp,
            warnings: [],
            anomaly: aiAnomaly,
            forecast: aiForecast,
            risk: aiRisk,
          },
          force: false,
        },
        controller.signal
      )
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    pondId,
    aiAnomalyStatus,
    aiRisk120Level,
    aiAnomalyTimestamp,
    aiEngine,
    aiReleaseVersion,
  ]);

  const detailChart = useMemo(() => {
    const rawSource =
      rangedReadings !== null
        ? rangedReadings
        : [...(pondSensorReadings ?? [])].reverse();

    const cfg =
      METRIC_CONFIG.find((m) => m.key === chartMetric) ?? METRIC_CONFIG[0];
    const buckets = bucketReadingsForChart(
      rawSource,
      chartRange,
      chartRange === '1d' ? 24 : 21
    );

    const pts = buckets
      .map((b) => ({ label: b.label, val: getMetricValue(b, chartMetric) }))
      .filter((p): p is { label: string; val: number } => p.val !== null);

    if (pts.length < 2) {
      return { rawCount: rawSource.length, ready: false as const };
    }

    const vals = pts.map((p) => p.val);
    const rawMin = Math.min(...vals);
    const rawMax = Math.max(...vals);
    const pad = Math.max(0.15, (rawMax - rawMin) * 0.12);
    const min = Math.min(rawMin - pad, cfg.minBound);
    const max = Math.max(rawMax + pad, cfg.maxBound);
    const span = Math.max(0.4, max - min);

    const coords = pts.map((pt, i) => {
      const x = (i / Math.max(1, pts.length - 1)) * 316;
      const y = 88 - ((pt.val - min) / span) * 76;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
      .join(' ');
    const areaPath = `${linePath} L 316 96 L 0 96 Z`;
    const last = coords[coords.length - 1];
    const lastPt = pts[pts.length - 1];

    const fmt = (v: number) =>
      chartMetric === 'tdsPpm'
        ? `${Math.round(v)}${cfg.unit}`
        : `${formatReading(v, cfg.decimals)}${cfg.unit}`;

    return {
      rawCount: rawSource.length,
      ready: true as const,
      linePath,
      areaPath,
      last,
      firstLabel: pts[0].label,
      midLabel: pts[Math.floor(pts.length / 2)].label,
      lastLabel: lastPt.label,
      latestText: fmt(lastPt.val),
      rangeText: `${fmt(rawMin)} – ${fmt(rawMax)}`,
    };
  }, [rangedReadings, pondSensorReadings, chartRange, chartMetric]);

  const matchedDevice = useMemo(
    () =>
      devices.find(
        (d) => d.pondId === pondId && d.type !== 'Gateway LoRa'
      ) ?? null,
    [devices, pondId]
  );

  if (!pond) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-6 text-center gap-3">
        <p className="text-[14px] font-semibold text-[#0f172a]">
          Kolam tidak ditemukan
        </p>
        <Link
          href="/mitra/ponds"
          className="h-[40px] px-5 rounded-full bg-[#0c6b98] text-white text-[13px] font-semibold inline-flex items-center"
        >
          Kembali ke Kolam
        </Link>
      </div>
    );
  }

  const pill = statusPillStyle(pond.status);
  const isCritical = pond.status === 'Kritis';
  const isWarning = pond.status === 'Perhatian';

  const lastSyncIso = pond.sensor?.readings?.[0]?.timestamp || pond.telemetry.recordedAt;
  const lastSyncLabel = lastSyncIso
    ? new Date(lastSyncIso).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : farm.sensorLastSyncedText;

  const phOut = pondPh != null && (pondPh < 6.5 || pondPh > 8.5);
  const tempOut = pondTemp != null && (pondTemp < 26 || pondTemp > 32);
  const ntuOut = pondNtu != null && pondNtu > 8.0;
  const tdsOut = pondTds != null && pondTds > 500;

  const phPos = pondPh != null ? clampPct(pondPh, 5.0, 10.0) : null;
  const tempPos = pondTemp != null ? clampPct(pondTemp, 20, 36) : null;
  const ntuPos = pondNtu != null ? clampPct(pondNtu, 0, 25) : null;
  const tdsPos = pondTds != null ? clampPct(pondTds, 0, 800) : null;

  const handleResolveAlert = async () => {
    setIsResolving(true);
    try {
      await resolvePondAlert(pond.id);
      toast.success(`Penanganan ${pond.name} dicatat`, {
        description: 'Status kolam diperbarui di database.',
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal memperbarui status kolam.'
      );
    } finally {
      setIsResolving(false);
    }
  };

  const openEditModal = () => {
    setEditName(pond.name);
    setEditSpecies(pond.species);
    setEditArea(String(pond.areaM2));
    setEditPop(String(pond.initialPopulation));
    setEditStage(pond.cycleStage);
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingEdit || !editName.trim()) return;
    setSavingEdit(true);
    try {
      await updatePond(pond.id, {
        name: editName.trim(),
        species: editSpecies,
        areaM2: Number(editArea) || pond.areaM2,
        initialPopulation: Number(editPop) || pond.initialPopulation,
        cycleStage: editStage,
      });
      toast.success('Informasi kolam berhasil diperbarui');
      setEditOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan kolam'
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const currentHorizonRisk = aiRisk?.overallByHorizon[selectedHorizon] ?? null;
  const riskMeta =
    currentHorizonRisk?.riskLevel
      ? RISK_STYLE[currentHorizonRisk.riskLevel]
      : null;

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen pb-8">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] grid grid-cols-12 items-center px-4 pt-[14px] pb-[15px] sticky top-0 z-30">
        <div className="col-span-2">
          <Link
            href="/mitra/ponds"
            aria-label="Kembali ke Kolam"
            className="size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>

        <h1 className="col-span-8 text-center text-[16px] font-semibold leading-[22px] text-[#0f172a] truncate">
          {pond.name}
        </h1>

        <div className="col-span-2 flex justify-end">
          <button
            type="button"
            onClick={openEditModal}
            aria-label="Edit kolam"
            className="size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] cursor-pointer transition-colors"
          >
            <Pencil className="size-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Hero Pond Summary Card */}
        <article className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-3">
          <div className="aspect-video bg-[#ebf5fa] rounded-[12px] relative overflow-hidden">
            <img
              src={pond.imageUrl || '/images/pond-1.jpg'}
              alt={pond.name}
              className="size-full object-cover"
            />
            <span
              className={`absolute right-[10px] top-[10px] ${pill.bg} border ${pill.border} rounded-full px-[11px] py-[3px] inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0f172a]`}
            >
              <span className={`size-[6px] rounded-full ${pill.dot}`} />
              <span>
                {pond.status} • Hari ke-{pond.cycleDay}
              </span>
            </span>

            <span className="absolute left-[10px] bottom-[10px] bg-black/60 backdrop-blur-sm text-white text-[10px] font-medium px-2.5 py-1 rounded-full">
              Live • {lastSyncLabel}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a] truncate">
                {pond.name} • {pond.species}
              </h2>
              <p className="text-[11px] font-medium leading-[16px] text-[#64748b] truncate">
                {farm.name} • {pond.areaM2} m² •{' '}
                {pond.initialPopulation.toLocaleString('id-ID')} ekor
              </p>
            </div>
            <span className="bg-[#e6f7f4] text-[#0d9488] text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0">
              {pond.harvest.readinessStatus}
            </span>
          </div>
        </article>

        {/* 3-Tab Segmented Navigation */}
        <div className="grid grid-cols-3 gap-2" role="tablist">
          {(
            [
              { key: 'air', label: 'Kualitas Air' },
              { key: 'ai', label: 'Diagnostik AI' },
              { key: 'info', label: 'Info & Panen' },
            ] as { key: DetailTab; label: string }[]
          ).map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className={`h-[38px] rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0c6b98] text-white'
                    : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: KUALITAS AIR */}
        {activeTab === 'air' && (
          <div className="flex flex-col gap-4">
            {/* 2x2 Real Hardware Sensor Grid */}
            <section className="grid grid-cols-2 gap-[10px]">
              {/* pH Air */}
              <div
                className={`bg-white border rounded-[16px] p-[13px] flex flex-col gap-2 ${
                  phOut ? 'border-[#fecaca]' : 'border-[#e2e8f0]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#64748b]">pH Air</span>
                  <span className="text-[10px] font-medium text-[#0d9488] bg-[#e6f7f4] px-2 py-0.5 rounded-full">
                    6,5–8,5
                  </span>
                </div>
                <p className="text-[22px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
                  {formatReading(pondPh, 2)}
                </p>
                <div className="bg-[#f1f5f9] h-[6px] rounded-full relative overflow-hidden">
                  <div className="absolute inset-y-0 left-[30%] right-[30%] bg-[#0d9488]/30 rounded-full" />
                  {phPos != null && (
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 h-[8px] w-[12px] rounded-full ring-2 ring-white ${
                        phOut ? 'bg-[#dc2626]' : 'bg-[#0c6b98]'
                      }`}
                      style={{ left: `calc(${phPos}% - 6px)` }}
                    />
                  )}
                </div>
              </div>

              {/* Suhu Air */}
              <div
                className={`bg-white border rounded-[16px] p-[13px] flex flex-col gap-2 ${
                  tempOut ? 'border-[#fde68a]' : 'border-[#e2e8f0]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#64748b]">
                    Suhu Air
                  </span>
                  <span className="text-[10px] font-medium text-[#0d9488] bg-[#e6f7f4] px-2 py-0.5 rounded-full">
                    26–32°C
                  </span>
                </div>
                <p className="text-[22px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
                  {pondTemp != null ? `${formatReading(pondTemp, 1)}°C` : '—'}
                </p>
                <div className="bg-[#f1f5f9] h-[6px] rounded-full relative overflow-hidden">
                  <div className="absolute inset-y-0 left-[37%] right-[25%] bg-[#0d9488]/30 rounded-full" />
                  {tempPos != null && (
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 h-[8px] w-[12px] rounded-full ring-2 ring-white ${
                        tempOut ? 'bg-[#d97706]' : 'bg-[#0c6b98]'
                      }`}
                      style={{ left: `calc(${tempPos}% - 6px)` }}
                    />
                  )}
                </div>
              </div>

              {/* Kekeruhan */}
              <div
                className={`bg-white border rounded-[16px] p-[13px] flex flex-col gap-2 ${
                  ntuOut ? 'border-[#fde68a]' : 'border-[#e2e8f0]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#64748b]">
                    Kekeruhan
                  </span>
                  <span className="text-[10px] font-medium text-[#0d9488] bg-[#e6f7f4] px-2 py-0.5 rounded-full">
                    ≤ 8 NTU
                  </span>
                </div>
                <p className="text-[22px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
                  {pondNtu != null ? `${formatReading(pondNtu, 1)} NTU` : '—'}
                </p>
                <div className="bg-[#f1f5f9] h-[6px] rounded-full relative overflow-hidden">
                  <div className="absolute inset-y-0 left-[4%] right-[68%] bg-[#0d9488]/30 rounded-full" />
                  {ntuPos != null && (
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 h-[8px] w-[12px] rounded-full ring-2 ring-white ${
                        ntuOut ? 'bg-[#d97706]' : 'bg-[#0c6b98]'
                      }`}
                      style={{ left: `calc(${ntuPos}% - 6px)` }}
                    />
                  )}
                </div>
              </div>

              {/* TDS */}
              <div
                className={`bg-white border rounded-[16px] p-[13px] flex flex-col gap-2 ${
                  tdsOut ? 'border-[#fde68a]' : 'border-[#e2e8f0]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#64748b]">TDS</span>
                  <span className="text-[10px] font-medium text-[#0d9488] bg-[#e6f7f4] px-2 py-0.5 rounded-full">
                    ≤ 500
                  </span>
                </div>
                <p className="text-[22px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
                  {pondTds != null ? `${Math.round(pondTds)} ppm` : '—'}
                </p>
                <div className="bg-[#f1f5f9] h-[6px] rounded-full relative overflow-hidden">
                  <div className="absolute inset-y-0 left-[4%] right-[37%] bg-[#0d9488]/30 rounded-full" />
                  {tdsPos != null && (
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 h-[8px] w-[12px] rounded-full ring-2 ring-white ${
                        tdsOut ? 'bg-[#d97706]' : 'bg-[#0c6b98]'
                      }`}
                      style={{ left: `calc(${tdsPos}% - 6px)` }}
                    />
                  )}
                </div>
              </div>
            </section>

            {/* Interactive Tren Kualitas Air Card (1 Hari / 7 Hari) */}
            <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[14px] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
                  Tren Kualitas Air
                </h3>
                <div className="bg-[#f1f5f9] border border-[#e2e8f0] rounded-full p-[2px] flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setChartRange('1d')}
                    className={`px-2.5 py-[2px] rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                      chartRange === '1d'
                        ? 'bg-[#0c6b98] text-white'
                        : 'text-[#64748b]'
                    }`}
                  >
                    1 Hari
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartRange('7d')}
                    className={`px-2.5 py-[2px] rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                      chartRange === '7d'
                        ? 'bg-[#0c6b98] text-white'
                        : 'text-[#64748b]'
                    }`}
                  >
                    7 Hari
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  {METRIC_CONFIG.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setChartMetric(m.key)}
                      className={`px-2.5 py-[3px] rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                        chartMetric === m.key
                          ? 'bg-[#0f172a] text-white'
                          : 'bg-[#f8fafc] border border-[#e2e8f0] text-[#64748b]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] font-medium text-[#64748b] tabular-nums">
                  {loadingChart ? 'Memuat...' : `${detailChart.rawCount} data`}
                </span>
              </div>

              <div className="bg-[#ebf5fa]/70 rounded-[12px] p-3 flex flex-col gap-2">
                {detailChart.ready ? (
                  <>
                    <div className="flex items-center justify-between text-[11px] font-medium">
                      <span className="text-[#0c6b98] tabular-nums">
                        Terbaru: {detailChart.latestText}
                      </span>
                      <span className="text-[#64748b] tabular-nums">
                        {detailChart.rangeText}
                      </span>
                    </div>

                    <div className="h-[96px] w-full relative">
                      <svg
                        viewBox="0 0 320 96"
                        className="w-full h-[96px] overflow-visible"
                      >
                        <defs>
                          <linearGradient id="detailAirGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0c6b98" stopOpacity="0.22" />
                            <stop offset="100%" stopColor="#0c6b98" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        <line
                          x1="0"
                          y1="24"
                          x2="320"
                          y2="24"
                          stroke="#cbd5e1"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <line
                          x1="0"
                          y1="60"
                          x2="320"
                          y2="60"
                          stroke="#cbd5e1"
                          strokeWidth="1"
                          strokeDasharray="3 3"
                        />
                        <path d={detailChart.areaPath} fill="url(#detailAirGrad)" />
                        <path
                          d={detailChart.linePath}
                          fill="none"
                          stroke="#0c6b98"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        {detailChart.last && (
                          <circle
                            cx={detailChart.last.x}
                            cy={detailChart.last.y}
                            r="4"
                            fill="#0c6b98"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                        )}
                      </svg>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-[#64748b]">
                      <span>{detailChart.firstLabel}</span>
                      <span>{detailChart.midLabel}</span>
                      <span className="font-semibold text-[#0f172a]">
                        {detailChart.lastLabel}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="h-[96px] flex items-center justify-center text-[12px] text-[#64748b] text-center">
                    {loadingChart
                      ? 'Mengambil histori sensor dari server...'
                      : `Data rentang ${chartRange === '1d' ? '1 hari' : '7 hari'} belum mencukupi.`}
                  </div>
                )}
              </div>
            </section>

            {/* Hardware Sensor Status Row */}
            <Link
              href="/mitra/devices"
              className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex items-center justify-between gap-2 hover:border-[#0c6b98]/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-[36px] rounded-full bg-[#ebf5fa] text-[#0c6b98] flex items-center justify-center shrink-0">
                  <Cpu className="size-[18px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#0f172a] truncate">
                    {matchedDevice?.name ?? `Node Sensor ${pond.name}`}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748b] truncate">
                    {(pond.sensor?.sourceType ?? 'supabase').toUpperCase()} •{' '}
                    {matchedDevice?.lastPingText ?? `Update ${lastSyncLabel}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="bg-[#e6f7f4] text-[#0d9488] text-[11px] font-semibold px-2 py-0.5 rounded-full">
                  {pond.sensor?.health === 'offline' ? 'Offline' : 'Online'}
                </span>
                <ChevronRight className="size-4 text-[#94a3b8]" />
              </div>
            </Link>
          </div>
        )}

        {/* TAB 2: DIAGNOSTIK AI */}
        {activeTab === 'ai' && (
          <div className="flex flex-col gap-4">
            {/* Verdict Hero Card */}
            <section
              className={`rounded-[16px] p-4 flex flex-col gap-2 border ${
                aiAnomaly?.status === 'anomaly' || isCritical
                  ? 'bg-[#fee2e2] border-[#fecaca]'
                  : aiAnomaly?.status === 'warning' || isWarning
                  ? 'bg-[#fef3c7] border-[#fde68a]'
                  : 'bg-[#e6f7f4] border-[#0d9488]/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0f172a]">
                  <Sparkles className="size-3.5 text-[#0c6b98]" />
                  <span>
                    {aiEngine === 'LIVE_WATER_V3' ? 'Live AI Engine V3' : 'Local Engine V3'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => loadAiDiagnostics()}
                  disabled={aiLoading}
                  className="bg-white/90 border border-[#e2e8f0] h-[28px] px-2.5 rounded-full text-[11px] font-medium text-[#0f172a] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`size-3 ${aiLoading ? 'animate-spin' : ''}`} />
                  <span>Muat Ulang</span>
                </button>
              </div>

              <h3 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
                {aiLoading
                  ? 'Menganalisis kualitas air...'
                  : aiAnomaly?.status === 'anomaly'
                  ? 'Anomali Kualitas Air Terdeteksi'
                  : aiAnomaly?.status === 'warning'
                  ? 'Parameter Perlu Perhatian'
                  : 'Kualitas Air Normal & Stabil'}
              </h3>

              <p className="text-[12px] font-medium text-[#0f172a]/80">
                {aiError ??
                  `${aiAnomaly?.historyAvailable ?? detailChart.rawCount} pembacaan sensor dievaluasi • Kualitas data ${aiAnomaly?.dataQuality ?? 'VALID'}`}
              </p>
            </section>

            {/* Explainable AI (LLM) Interpretation Card */}
            <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className="text-[14px] font-semibold text-[#0f172a] truncate">
                    Interpretasi Explainable AI
                  </h3>
                  {xaiData && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                        xaiData.mode === 'LIVE_LLM'
                          ? 'bg-[#ebf5fa] text-[#0c6b98]'
                          : 'bg-[#f1f5f9] text-[#64748b]'
                      }`}
                    >
                      {xaiData.mode === 'LIVE_LLM'
                        ? `LLM • ${xaiData.provider}`
                        : 'XAI Terstruktur'}
                    </span>
                  )}
                </div>
                {aiAnomaly && aiRisk && aiForecast && (
                  <button
                    type="button"
                    disabled={xaiLoading}
                    onClick={() =>
                      void fetchXaiExplanation({
                        pondName: pond.name,
                        species: pond.species,
                        cycleDay: pond.cycleDay,
                        telemetry: {
                          ph: pondPh,
                          temperatureC: pondTemp,
                          turbidityNtu: pondNtu,
                          tdsPpm: pondTds,
                          recordedAt: pondRecordedAt,
                        },
                        analysis: {
                          engine: aiEngine ?? 'LOCAL_V3_ENGINE',
                          releaseVersion: aiReleaseVersion,
                          observedAt: aiAnomaly.latestTimestamp ?? null,
                          warnings: [],
                          anomaly: aiAnomaly,
                          forecast: aiForecast,
                          risk: aiRisk,
                        },
                        force: true,
                      })
                    }
                    className="bg-[#f8fafc] border border-[#e2e8f0] h-[26px] px-2.5 rounded-full text-[10px] font-semibold text-[#0f172a] inline-flex items-center gap-1 cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    <RefreshCw
                      className={`size-3 ${xaiLoading ? 'animate-spin' : ''}`}
                    />
                    <span>Analisis</span>
                  </button>
                )}
              </div>

              {xaiLoading && !xaiData && (
                <div className="flex flex-col gap-2">
                  <div className="h-4 w-3/4 rounded-full bg-[#f1f5f9] animate-pulse" />
                  <div className="h-12 w-full rounded-[12px] bg-[#f1f5f9] animate-pulse" />
                  <div className="h-16 w-full rounded-[12px] bg-[#f1f5f9] animate-pulse" />
                </div>
              )}

              {xaiError && !xaiData && (
                <p className="text-[12px] text-[#dc2626]">{xaiError}</p>
              )}

              {xaiData && (
                <>
                  <div className="bg-[#ebf5fa]/70 rounded-[12px] p-3 flex flex-col gap-1">
                    <p className="text-[13px] font-semibold text-[#0f172a]">
                      {xaiData.headline}
                    </p>
                    <p className="text-[12px] leading-[18px] text-[#0f172a]/85">
                      {xaiData.summary}
                    </p>
                  </div>

                  {/* Interpretasi Data Sensor Nyata */}
                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                      Interpretasi Data Sensor
                    </p>
                    <div className="flex flex-col gap-2">
                      {xaiData.dataInterpretation.map((item) => (
                        <div
                          key={item.parameter}
                          className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] p-2.5 flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-[#0f172a]">
                              {item.label} •{' '}
                              <span className="tabular-nums text-[#0c6b98]">
                                {item.valueText}
                              </span>
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${XAI_STATUS_STYLE[item.status]}`}
                            >
                              {item.status}
                            </span>
                          </div>
                          <p className="text-[11px] leading-[16px] text-[#64748b]">
                            {item.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bedah 3 Model AI */}
                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                      Analisis Model AI (A • B • C)
                    </p>
                    <div className="flex flex-col gap-2">
                      <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] p-2.5">
                        <p className="text-[11px] font-semibold text-[#0c6b98]">
                          Model A • Deteksi Anomali
                        </p>
                        <p className="text-[11px] leading-[16px] text-[#0f172a]/85 mt-0.5">
                          {xaiData.modelInterpretation.modelA}
                        </p>
                      </div>
                      <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] p-2.5">
                        <p className="text-[11px] font-semibold text-[#0c6b98]">
                          Model B • Prakiraan 30–120 Menit
                        </p>
                        <p className="text-[11px] leading-[16px] text-[#0f172a]/85 mt-0.5">
                          {xaiData.modelInterpretation.modelB}
                        </p>
                      </div>
                      <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] p-2.5">
                        <p className="text-[11px] font-semibold text-[#0c6b98]">
                          Model C • Indikator Risiko
                        </p>
                        <p className="text-[11px] leading-[16px] text-[#0f172a]/85 mt-0.5">
                          {xaiData.modelInterpretation.modelC}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Prioritas Tindakan */}
                  {xaiData.priorityActions.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-[#64748b]">
                        Prioritas Tindakan Lapangan
                      </p>
                      <ul className="flex flex-col gap-1.5">
                        {xaiData.priorityActions.map((act, idx) => (
                          <li
                            key={`${idx}-${act.slice(0, 16)}`}
                            className="bg-[#e6f7f4]/60 border border-[#0d9488]/20 rounded-[12px] px-3 py-2 text-[11px] leading-[16px] text-[#0f172a]"
                          >
                            <span className="font-semibold text-[#0d9488]">
                              {idx + 1}.{' '}
                            </span>
                            {act}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="border-t border-[#e2e8f0] pt-2.5 flex flex-col gap-1">
                    {xaiData.cached && (
                      <p className="text-[10px] font-medium text-[#0c6b98]">
                        Cache stabil • Auto-update saat status berubah atau maks. 1×/24 jam
                      </p>
                    )}
                    <p className="text-[10px] leading-[15px] text-[#64748b]">
                      {xaiData.confidenceNote}
                    </p>
                  </div>
                </>
              )}
            </section>

            {/* Risk Horizon Card */}
            <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[#0f172a]">
                  Indikator Risiko Multi-Horizon
                </h3>
                <div className="flex items-center gap-1">
                  {RISK_HORIZONS.map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setSelectedHorizon(h)}
                      className={`h-[26px] px-2.5 rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                        selectedHorizon === h
                          ? 'bg-[#0f172a] text-white'
                          : 'bg-[#f8fafc] border border-[#e2e8f0] text-[#64748b]'
                      }`}
                    >
                      +{h}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[22px] font-bold text-[#0f172a] tabular-nums">
                    {currentHorizonRisk?.riskScore != null
                      ? `${Math.round(currentHorizonRisk.riskScore)}/100`
                      : '—'}
                  </span>
                  {riskMeta && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${riskMeta.pill}`}
                    >
                      Risiko {riskMeta.label}
                    </span>
                  )}
                </div>

                <div className="h-[8px] w-full bg-[#e2e8f0] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${riskMeta?.bar ?? 'bg-[#0d9488]'}`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(4, currentHorizonRisk?.riskScore ?? 10)
                      )}%`,
                    }}
                  />
                </div>

                <p className="text-[11px] font-medium text-[#64748b]">
                  Faktor dominan:{' '}
                  <span className="text-[#0f172a] font-semibold">
                    {currentHorizonRisk?.highestContributingParameter
                      ? PARAMETER_LABELS[currentHorizonRisk.highestContributingParameter]
                      : 'Semua parameter stabil'}
                  </span>
                </p>
              </div>

              {/* Per-Parameter AI Breakdown */}
              {aiAnomaly && (
                <div className="divide-y divide-[#e2e8f0]">
                  {WATER_PARAMETERS.map((param) => {
                    const info = aiAnomaly.parameters[param];
                    const forecastTarget =
                      aiForecast?.byParameter?.[param]?.[selectedHorizon] ?? null;
                    const paramRisk =
                      aiRisk?.byParameter?.[param]?.[selectedHorizon] ?? null;
                    const badge =
                      ANOMALY_BADGE[info?.status ?? 'insufficient_data'];
                    return (
                      <div
                        key={param}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[#0f172a]">
                            {PARAMETER_LABELS[param]}
                          </p>
                          <p className="text-[11px] text-[#64748b] tabular-nums">
                            {info?.value != null
                              ? `${formatReading(info.value, param === 'tds' ? 0 : 2)} ${info.unit}`
                              : 'Belum ada data'}
                            {forecastTarget?.predictedValue != null &&
                              ` • Prediksi +${selectedHorizon}m: ${formatReading(
                                forecastTarget.predictedValue,
                                param === 'tds' ? 0 : 2
                              )} ${info.unit}`}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {paramRisk?.riskScore != null && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#f1f5f9] text-[#0f172a] tabular-nums">
                              Skor {Math.round(paramRisk.riskScore)}
                            </span>
                          )}
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Recommendations Card */}
            <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Rekomendasi Tindakan
              </h3>

              {aiRecommendations.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {aiRecommendations.map((rec, idx) => (
                    <div
                      key={`${rec.title}-${idx}`}
                      className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] p-3 flex items-start gap-2.5"
                    >
                      {rec.severity === 'Kritis' ? (
                        <AlertTriangle className="size-4 text-[#dc2626] shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="size-4 text-[#0d9488] shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-[13px] font-semibold text-[#0f172a]">
                          {rec.title}
                        </p>
                        <p className="text-[11px] text-[#64748b] mt-0.5">
                          {rec.action}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[12px] text-[#64748b]">
                  Parameter air berada di rentang aman. Lanjutkan pemantauan sensor secara berkala.
                </p>
              )}

              {(isCritical || isWarning) && (
                <button
                  type="button"
                  disabled={isResolving}
                  onClick={handleResolveAlert}
                  className="bg-[#0c6b98] hover:bg-[#09557a] disabled:opacity-60 h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="size-[18px]" />
                  <span>
                    {isResolving ? 'Memperbarui...' : 'Tandai Sudah Ditangani'}
                  </span>
                </button>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: INFO & PANEN */}
        {activeTab === 'info' && (
          <div className="flex flex-col gap-4">
            {/* Informasi Kolam */}
            <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#0f172a]">
                  Informasi Kolam
                </h3>
                <button
                  type="button"
                  onClick={openEditModal}
                  className="text-[11px] font-semibold text-[#0c6b98] hover:underline cursor-pointer"
                >
                  Edit Data
                </button>
              </div>

              <div className="divide-y divide-[#e2e8f0] text-[13px]">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Komoditas</span>
                  <span className="font-semibold text-[#0f172a]">{pond.species}</span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Umur Budidaya</span>
                  <span className="font-semibold text-[#0f172a]">
                    Hari ke-{pond.cycleDay}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Dimensi Kolam</span>
                  <span className="font-semibold text-[#0f172a]">
                    {pond.areaM2} m² • Kedalaman {pond.depthM} m
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Populasi Awal</span>
                  <span className="font-semibold text-[#0f172a]">
                    {pond.initialPopulation.toLocaleString('id-ID')} ekor
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Tanggal Tebar</span>
                  <span className="font-semibold text-[#0f172a]">
                    {pond.stockedDate ? formatDateId(pond.stockedDate) : '—'}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Fase Budidaya</span>
                  <span className="font-semibold text-[#0f172a]">
                    {pond.cycleStage}
                  </span>
                </div>
              </div>
            </section>

            {/* Pertumbuhan & Estimasi Panen */}
            <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <h3 className="text-[14px] font-semibold text-[#0f172a]">
                Pertumbuhan &amp; Estimasi Panen
              </h3>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-[#e6f7f4] rounded-[12px] p-3">
                  <p className="text-[11px] font-medium text-[#0f172a]">
                    Estimasi Biomassa
                  </p>
                  <p className="text-[18px] font-bold text-[#0f172a] tabular-nums mt-0.5">
                    {formatWeightKg(pond.harvest.estimatedBiomassKg)}
                  </p>
                </div>
                <div className="bg-[#ebf5fa] rounded-[12px] p-3">
                  <p className="text-[11px] font-medium text-[#0f172a]">
                    Bobot Rata-rata
                  </p>
                  <p className="text-[18px] font-bold text-[#0f172a] tabular-nums mt-0.5">
                    {pond.harvest.avgWeightG} g
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[#e2e8f0] text-[13px]">
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Survival Rate (SR)</span>
                  <span className="font-semibold text-[#0d9488]">
                    {pond.harvest.survivalRatePct}%
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Target Ukuran Panen</span>
                  <span className="font-semibold text-[#0f172a]">
                    {pond.harvest.targetSizeRangeG}
                  </span>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <span className="text-[#64748b]">Jendela Panen</span>
                  <span className="font-semibold text-[#0f172a]">
                    {pond.harvest.windowStart !== '-'
                      ? `${formatDateId(pond.harvest.windowStart)} – ${formatDateId(pond.harvest.windowEnd)}`
                      : '—'}
                  </span>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* Edit Modal (Figma Main Style) */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-[360px] bg-white rounded-[20px] border border-[#e2e8f0] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#0f172a]">
                Edit Informasi Kolam
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="size-8 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-[#0f172a]">
                  Nama Kolam
                </span>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-3 rounded-[12px] text-[13px] text-[#0f172a]"
                  required
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#0f172a]">
                    Komoditas
                  </span>
                  <select
                    value={editSpecies}
                    onChange={(e) => setEditSpecies(e.target.value as FishSpecies)}
                    className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-2.5 rounded-[12px] text-[13px] text-[#0f172a]"
                  >
                    <option value="Lele">Lele</option>
                    <option value="Nila">Nila</option>
                    <option value="Bandeng">Bandeng</option>
                    <option value="Udang Vaname">Udang Vaname</option>
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#0f172a]">
                    Luas (m²)
                  </span>
                  <input
                    type="number"
                    min={10}
                    value={editArea}
                    onChange={(e) => setEditArea(e.target.value)}
                    className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-3 rounded-[12px] text-[13px] text-[#0f172a]"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#0f172a]">
                    Populasi Awal
                  </span>
                  <input
                    type="number"
                    min={100}
                    value={editPop}
                    onChange={(e) => setEditPop(e.target.value)}
                    className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-3 rounded-[12px] text-[13px] text-[#0f172a]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-[#0f172a]">
                    Fase Budidaya
                  </span>
                  <select
                    value={editStage}
                    onChange={(e) => setEditStage(e.target.value as CycleStage)}
                    className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-2.5 rounded-[12px] text-[13px] text-[#0f172a]"
                  >
                    <option value="Persiapan">Persiapan</option>
                    <option value="Tebar Benih">Tebar Benih</option>
                    <option value="Pertumbuhan">Pertumbuhan</option>
                    <option value="Menjelang Panen">Menjelang Panen</option>
                    <option value="Siap Panen">Siap Panen</option>
                  </select>
                </label>
              </div>

              <button
                type="submit"
                disabled={savingEdit}
                className="mt-1 bg-[#0c6b98] hover:bg-[#09557a] disabled:opacity-60 h-[44px] rounded-full text-white text-[14px] font-semibold cursor-pointer transition-colors"
              >
                {savingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MitraPondDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <PondDetailContent />
    </Suspense>
  );
}
