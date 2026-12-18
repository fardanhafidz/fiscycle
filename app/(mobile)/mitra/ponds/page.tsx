'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, ChevronLeft, PlusCircle } from 'lucide-react';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading, formatWeightKg } from '@/lib/format';
import {
  fetchPondRangeReadings,
  bucketReadingsForChart,
  getMetricValue,
  type ChartTimeRange,
  type ChartMetricKey,
} from '@/lib/sensorRange';
import type { PondStatus } from '@/lib/types';
import type { NormalizedReading } from '@/lib/types/pools';

type FilterStatus = 'Semua' | PondStatus;

function clampPct(val: number, min: number, max: number): number {
  if (max <= min) return 50;
  return Math.max(4, Math.min(92, ((val - min) / (max - min)) * 100));
}

const CHART_METRICS: {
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

export default function MitraPondsPage() {
  const ponds = useMitraStore((s) => s.ponds);
  const devices = useMitraStore((s) => s.devices);
  const getPondSummaryCounts = useMitraStore((s) => s.getPondSummaryCounts);

  const [viewMode, setViewMode] = useState<'aktif' | 'riwayat'>('aktif');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('Semua');
  const [selectedPondId, setSelectedPondId] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<ChartTimeRange>('1d');
  const [chartMetric, setChartMetric] = useState<ChartMetricKey>('ph');
  const [rangedReadings, setRangedReadings] = useState<NormalizedReading[] | null>(
    null
  );
  const [loadingRange, setLoadingRange] = useState(false);

  const counts = useMemo(() => getPondSummaryCounts(), [getPondSummaryCounts, ponds]);
  const onlineDevices = useMemo(
    () => devices.filter((d) => d.status === 'Online').length,
    [devices]
  );

  const filteredPonds = useMemo(() => {
    if (statusFilter === 'Semua') return ponds;
    return ponds.filter((p) => p.status === statusFilter);
  }, [ponds, statusFilter]);

  const featuredPond = useMemo(() => {
    if (selectedPondId) {
      const match = filteredPonds.find((p) => p.id === selectedPondId);
      if (match) return match;
    }
    return filteredPonds[0] ?? ponds[0];
  }, [filteredPonds, ponds, selectedPondId]);

  const otherPonds = useMemo(() => {
    if (!featuredPond) return [];
    return filteredPonds.filter((p) => p.id !== featuredPond.id);
  }, [filteredPonds, featuredPond]);

  const featuredPondId = featuredPond?.id ?? null;
  const featuredRecordedAt = featuredPond?.telemetry.recordedAt ?? null;

  useEffect(() => {
    if (!featuredPondId) return;
    const controller = new AbortController();

    (async () => {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoadingRange(true);
      try {
        const rows = await fetchPondRangeReadings(
          featuredPondId,
          timeRange,
          featuredRecordedAt,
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
          setLoadingRange(false);
        }
      }
    })();

    return () => controller.abort();
  }, [featuredPondId, featuredRecordedAt, timeRange]);

  const totalBiomassKg = useMemo(
    () => ponds.reduce((acc, p) => acc + p.harvest.estimatedBiomassKg, 0),
    [ponds]
  );

  const readyHarvestCount = useMemo(
    () => ponds.filter((p) => p.harvest.readinessStatus === 'Siap Panen').length,
    [ponds]
  );

  const phVal = featuredPond?.telemetry.ph ?? null;
  const tempVal = featuredPond?.telemetry.temperatureC ?? null;
  const ntuVal = featuredPond?.telemetry.turbidityNtu ?? null;
  const tdsVal = featuredPond?.telemetry.tdsPpm ?? null;

  const phPos = phVal != null ? clampPct(phVal, 5.0, 10.0) : null;
  const tempPos = tempVal != null ? clampPct(tempVal, 20, 36) : null;
  const ntuPos = ntuVal != null ? clampPct(ntuVal, 0, 25) : null;
  const tdsPos = tdsVal != null ? clampPct(tdsVal, 0, 800) : null;

  const sourceReadings = useMemo(() => {
    if (rangedReadings !== null) return rangedReadings;
    const fallback = featuredPond?.sensor?.readings ?? [];
    return [...fallback].reverse();
  }, [rangedReadings, featuredPond]);

  const chartSeries = useMemo(() => {
    const cfg =
      CHART_METRICS.find((m) => m.key === chartMetric) ?? CHART_METRICS[0];
    const buckets = bucketReadingsForChart(
      sourceReadings,
      timeRange,
      timeRange === '1d' ? 24 : 21
    );
    const points = buckets
      .map((b) => ({
        label: b.label,
        val: getMetricValue(b, chartMetric),
      }))
      .filter((p): p is { label: string; val: number } => p.val !== null);

    if (points.length < 2) return null;

    const values = points.map((p) => p.val);
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const min = Math.min(rawMin, cfg.minBound);
    const max = Math.max(rawMax, cfg.maxBound);
    const span = Math.max(0.5, max - min);

    const coords = points.map((pt, i) => {
      const x = (i / Math.max(1, points.length - 1)) * 316;
      const y = 48 - ((pt.val - min) / span) * 38;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
      .join(' ');
    const areaPath = `${linePath} L 316 56 L 0 56 Z`;
    const last = coords[coords.length - 1];

    return {
      linePath,
      areaPath,
      last,
      firstLabel: points[0].label,
      midLabel: points[Math.floor(points.length / 2)].label,
      lastLabel: points[points.length - 1].label,
      rangeText: `${formatReading(rawMin, cfg.decimals)}${cfg.unit} – ${formatReading(rawMax, cfg.decimals)}${cfg.unit}`,
    };
  }, [sourceReadings, timeRange, chartMetric]);

  const statusPillStyle = (status: PondStatus) => {
    if (status === 'Kritis') {
      return { bg: 'bg-[#fee2e2]', border: 'border-[#dc2626]', dot: 'bg-[#dc2626]' };
    }
    if (status === 'Perhatian') {
      return { bg: 'bg-[#fef3c7]', border: 'border-[#d97706]', dot: 'bg-[#d97706]' };
    }
    return { bg: 'bg-[#e6f7f4]', border: 'border-[#0d9488]', dot: 'bg-[#0d9488]' };
  };

  const harvestWindowLabel = useMemo(() => {
    if (!featuredPond) return 'Belum Siap';
    return featuredPond.harvest.readinessStatus;
  }, [featuredPond]);

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 pt-[14px] pb-[16px] flex flex-col gap-[7px] sticky top-0 z-20">
        <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
          Kolam &amp; Ikan
        </h1>
        <Link
          href="/mitra/devices"
          className="inline-flex items-center gap-[6px] text-[11px] font-medium leading-[16px] text-[#64748b] w-fit hover:text-[#0c6b98]"
        >
          <span className="size-[6px] rounded-full bg-[#0d9488] shrink-0" />
          <span>
            {onlineDevices}/{devices.length} Sensor Aktif
          </span>
          <ChevronRight className="size-[14px]" />
        </Link>
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        {/* Tablist - Tampilan kolam */}
        <div className="grid grid-cols-2 gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'aktif'}
            onClick={() => setViewMode('aktif')}
            className={`h-[40px] rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'aktif'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Kolam Aktif
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'riwayat'}
            onClick={() => setViewMode('riwayat')}
            className={`h-[40px] rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'riwayat'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Riwayat
          </button>
        </div>

        {viewMode === 'aktif' ? (
          <>
            {/* CTA Tambah Kolam Baru */}
            <Link
              href="/mitra/ponds/new"
              className="w-full h-[44px] rounded-full bg-[#0c6b98] hover:bg-[#09557a] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <PlusCircle className="size-5" />
              <span>Tambah Kolam Baru</span>
            </Link>

            {/* Section - Ringkasan Produksi (3 Real Pills) */}
            <section className="grid grid-cols-3 gap-[8px]">
              <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[9px] text-center">
                <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] tabular-nums">
                  {counts.total}
                </p>
                <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                  Aktif
                </p>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[9px] text-center">
                <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] tabular-nums">
                  {formatWeightKg(totalBiomassKg)}
                </p>
                <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                  Est. Biomassa
                </p>
              </div>

              <div className="bg-[#e6f7f4] rounded-[12px] pt-[8px] pb-[10px] px-[8px] text-center">
                <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] tabular-nums">
                  {readyHarvestCount}
                </p>
                <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                  Siap Panen
                </p>
              </div>
            </section>

            {/* Filter Status Kolam */}
            <div className="flex gap-[6px] items-center overflow-x-auto pb-[2px] no-scrollbar">
              {(
                [
                  { key: 'Semua', label: `Semua (${counts.total})` },
                  { key: 'Baik', label: `Baik (${counts.baik})` },
                  { key: 'Perhatian', label: `Perhatian (${counts.perhatian})` },
                  { key: 'Kritis', label: `Kritis (${counts.kritis})` },
                ] as { key: FilterStatus; label: string }[]
              ).map((chip) => {
                const active = statusFilter === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => {
                      setStatusFilter(chip.key);
                      setSelectedPondId(null);
                    }}
                    className={`h-[32px] px-[12px] rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0f172a] text-white'
                        : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {/* Article - Featured Pond Detail Card */}
            {featuredPond && (
              <article className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-3">
                {/* Clean Pond Photo with Top-Right Pill Only */}
                <Link
                  href={`/mitra/ponds/${featuredPond.id}`}
                  className="aspect-video bg-[#ebf5fa] rounded-[12px] relative overflow-hidden block"
                >
                  <img
                    src={featuredPond.imageUrl || '/images/pond-1.jpg'}
                    alt={featuredPond.name}
                    className="size-full object-cover"
                  />
                  {(() => {
                    const pill = statusPillStyle(featuredPond.status);
                    return (
                      <div
                        className={`absolute right-[10px] top-[10px] ${pill.bg} border ${pill.border} rounded-full px-[11px] py-[3px] flex items-center gap-1`}
                      >
                        <span className={`size-[6px] rounded-full ${pill.dot}`} />
                        <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                          {featuredPond.status} • Hari ke-{featuredPond.cycleDay}
                        </span>
                      </div>
                    );
                  })()}
                </Link>

                {/* Title & Harvest Status */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a] truncate">
                      {featuredPond.name} • {featuredPond.species}
                    </h2>
                    <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                      {featuredPond.initialPopulation.toLocaleString('id-ID')} ekor • Est.{' '}
                      {formatWeightKg(featuredPond.harvest.estimatedBiomassKg)}
                    </p>
                  </div>
                  <Link
                    href={`/mitra/ponds/${featuredPond.id}`}
                    className="text-[11px] font-medium leading-[16px] text-[#0c6b98] shrink-0 hover:underline"
                  >
                    {harvestWindowLabel}
                  </Link>
                </div>

                {/* Real-Time Sensor Trend (1 Hari / 7 Hari Toggle) + 4 Gauges */}
                <div className="bg-[#ebf5fa] rounded-[12px] p-3 flex flex-col gap-2.5">
                  {/* Top Row: Title + 1 Hari / 7 Hari Segmented Toggle */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold leading-[16px] text-[#0f172a]">
                      Tren Sensor
                    </span>
                    <div className="bg-white border border-[#e2e8f0] rounded-full p-[2px] flex items-center">
                      <button
                        type="button"
                        onClick={() => setTimeRange('1d')}
                        className={`px-2.5 py-[2px] rounded-full text-[10px] font-semibold leading-[14px] cursor-pointer transition-colors ${
                          timeRange === '1d'
                            ? 'bg-[#0c6b98] text-white'
                            : 'text-[#64748b]'
                        }`}
                      >
                        1 Hari
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimeRange('7d')}
                        className={`px-2.5 py-[2px] rounded-full text-[10px] font-semibold leading-[14px] cursor-pointer transition-colors ${
                          timeRange === '7d'
                            ? 'bg-[#0c6b98] text-white'
                            : 'text-[#64748b]'
                        }`}
                      >
                        7 Hari
                      </button>
                    </div>
                  </div>

                  {/* Second Row: Metric Selector + Sample Count */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {CHART_METRICS.map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setChartMetric(m.key)}
                          className={`px-2 py-[2px] rounded-full text-[10px] font-medium leading-[14px] cursor-pointer transition-colors ${
                            chartMetric === m.key
                              ? 'bg-[#0f172a] text-white'
                              : 'bg-white border border-[#e2e8f0] text-[#64748b]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                    <span className="text-[10px] font-medium text-[#64748b] tabular-nums">
                      {loadingRange ? 'Memuat...' : `${sourceReadings.length} data`}
                    </span>
                  </div>

                  {/* Real Hardware Curve Chart */}
                  {chartSeries ? (
                    <div className="flex flex-col gap-1 pt-0.5">
                      <div className="flex items-center justify-between text-[10px] text-[#0c6b98] font-medium tabular-nums">
                        <span>Rentang {timeRange === '1d' ? '24 jam' : '7 hari'}</span>
                        <span>{chartSeries.rangeText}</span>
                      </div>
                      <div className="h-[56px] w-full relative">
                        <svg
                          viewBox="0 0 320 56"
                          className="w-full h-[56px] overflow-visible"
                        >
                          <defs>
                            <linearGradient id="pondSensorArea" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#0c6b98" stopOpacity="0.22" />
                              <stop offset="100%" stopColor="#0c6b98" stopOpacity="0.02" />
                            </linearGradient>
                          </defs>
                          <path d={chartSeries.areaPath} fill="url(#pondSensorArea)" />
                          <path
                            d={chartSeries.linePath}
                            fill="none"
                            stroke="#0c6b98"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {chartSeries.last && (
                            <circle
                              cx={chartSeries.last.x}
                              cy={chartSeries.last.y}
                              r="4"
                              fill="#0c6b98"
                              stroke="#ffffff"
                              strokeWidth="1.5"
                            />
                          )}
                        </svg>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-[#64748b]">
                        <span>{chartSeries.firstLabel}</span>
                        <span>{chartSeries.midLabel}</span>
                        <span>{chartSeries.lastLabel}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="h-[56px] flex items-center justify-center text-[11px] text-[#64748b] bg-white/60 rounded-[8px]">
                      {loadingRange
                        ? 'Mengambil data sensor dari server...'
                        : `Data rentang ${timeRange === '1d' ? '1 hari' : '7 hari'} belum mencukupi`}
                    </div>
                  )}

                  {/* 2x2 Real Hardware Parameter Range Bars */}
                  <div className="border-t border-[#e2e8f0] pt-[11px] grid grid-cols-2 gap-[10px]">
                    {/* pH */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px] font-medium leading-[16px] text-[#0f172a]">
                        <span>pH</span>
                        <span className="tabular-nums">{formatReading(phVal, 2)}</span>
                      </div>
                      <div className="bg-white h-[8px] rounded-full relative overflow-hidden">
                        <div className="absolute inset-y-0 left-[30%] right-[30%] bg-[#0d9488]/35 rounded-full" />
                        {phPos != null && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 bg-[#0c6b98] h-[10px] w-[14px] rounded-full ring-2 ring-white"
                            style={{ left: `calc(${phPos}% - 7px)` }}
                          />
                        )}
                      </div>
                    </div>

                    {/* Suhu */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px] font-medium leading-[16px] text-[#0f172a]">
                        <span>Suhu</span>
                        <span className="tabular-nums">
                          {tempVal != null ? `${formatReading(tempVal, 1)}°C` : '—'}
                        </span>
                      </div>
                      <div className="bg-white h-[8px] rounded-full relative overflow-hidden">
                        <div className="absolute inset-y-0 left-[37%] right-[25%] bg-[#0d9488]/35 rounded-full" />
                        {tempPos != null && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 bg-[#0c6b98] h-[10px] w-[14px] rounded-full ring-2 ring-white"
                            style={{ left: `calc(${tempPos}% - 7px)` }}
                          />
                        )}
                      </div>
                    </div>

                    {/* Kekeruhan (NTU) */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px] font-medium leading-[16px] text-[#0f172a]">
                        <span>Kekeruhan</span>
                        <span className="tabular-nums">
                          {ntuVal != null ? `${formatReading(ntuVal, 1)} NTU` : '—'}
                        </span>
                      </div>
                      <div className="bg-white h-[8px] rounded-full relative overflow-hidden">
                        <div className="absolute inset-y-0 left-[4%] right-[68%] bg-[#0d9488]/35 rounded-full" />
                        {ntuPos != null && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 bg-[#0c6b98] h-[10px] w-[14px] rounded-full ring-2 ring-white"
                            style={{ left: `calc(${ntuPos}% - 7px)` }}
                          />
                        )}
                      </div>
                    </div>

                    {/* TDS */}
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center justify-between text-[11px] font-medium leading-[16px] text-[#0f172a]">
                        <span>TDS</span>
                        <span className="tabular-nums">
                          {tdsVal != null ? `${Math.round(tdsVal)} ppm` : '—'}
                        </span>
                      </div>
                      <div className="bg-white h-[8px] rounded-full relative overflow-hidden">
                        <div className="absolute inset-y-0 left-[4%] right-[37%] bg-[#0d9488]/35 rounded-full" />
                        {tdsPos != null && (
                          <div
                            className="absolute top-1/2 -translate-y-1/2 bg-[#0c6b98] h-[10px] w-[14px] rounded-full ring-2 ring-white"
                            style={{ left: `calc(${tdsPos}% - 7px)` }}
                          />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <Link
                  href={`/mitra/ponds/${featuredPond.id}`}
                  className="w-full h-[42px] rounded-full bg-[#0c6b98] hover:bg-[#09557a] text-white text-[13px] font-semibold flex items-center justify-center transition-colors"
                >
                  Lihat Diagnostik Air &amp; AI Lengkap
                </Link>
              </article>
            )}

            {/* Section - Kolam Lainnya */}
            {otherPonds.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
                  Kolam Lainnya
                </h2>

                <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
                  {otherPonds.map((pond) => {
                    const pill = statusPillStyle(pond.status);
                    return (
                      <div
                        key={pond.id}
                        className="p-3 flex items-center gap-3"
                      >
                        <img
                          src={pond.imageUrl || '/images/pond-2.jpg'}
                          alt={pond.name}
                          className="size-[44px] rounded-[12px] object-cover shrink-0 bg-[#ebf5fa]"
                        />

                        <button
                          type="button"
                          onClick={() => setSelectedPondId(pond.id)}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[14px] font-semibold text-[#0f172a] truncate">
                              {pond.name} • {pond.species}
                            </span>
                            <span
                              className={`${pill.bg} px-2 py-0.5 rounded-full text-[11px] font-medium text-[#0f172a] inline-flex items-center gap-1 shrink-0`}
                            >
                              <span className={`size-[6px] rounded-full ${pill.dot}`} />
                              {pond.status}
                            </span>
                          </div>
                          <p className="text-[11px] font-medium text-[#64748b] mt-0.5">
                            H-{pond.cycleDay} • pH {formatReading(pond.telemetry.ph, 2)} •{' '}
                            {pond.telemetry.temperatureC != null
                              ? `${formatReading(pond.telemetry.temperatureC, 1)}°C`
                              : '—'}
                          </p>
                        </button>

                        <Link
                          href={`/mitra/ponds/${pond.id}`}
                          className="p-1.5 rounded-full hover:bg-[#f1f5f9] text-[#64748b] shrink-0"
                          aria-label={`Buka detail ${pond.name}`}
                        >
                          <ChevronRight className="size-4" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        ) : (
          /* Riwayat Tab */
          <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#0f172a]">
                Riwayat Siklus &amp; Panen
              </h2>
              <button
                type="button"
                onClick={() => setViewMode('aktif')}
                className="text-[12px] font-medium text-[#0c6b98] flex items-center gap-0.5 cursor-pointer"
              >
                <ChevronLeft className="size-3.5" /> Kembali
              </button>
            </div>
            <div className="divide-y divide-[#e2e8f0]">
              {ponds.map((p) => (
                <Link
                  key={p.id}
                  href={`/mitra/ponds/${p.id}`}
                  className="py-3 flex items-center justify-between hover:bg-[#f8fafc] rounded-lg px-1 transition-colors"
                >
                  <div>
                    <p className="text-[13px] font-semibold text-[#0f172a]">
                      {p.name} ({p.species})
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      Tebar {p.stockedDate} • SR {p.harvest.survivalRatePct}% •{' '}
                      {p.harvest.estimatedBiomassKg} kg
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold text-[#0c6b98]">
                    {p.harvest.readinessStatus}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
