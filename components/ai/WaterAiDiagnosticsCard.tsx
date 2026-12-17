'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FlaskConical,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  EXPO_SCENARIOS,
  buildExpoScenarioReadings,
  type ExpoScenarioId,
} from '@/lib/ai/expoDemo';
import {
  PARAMETER_LABELS,
  RISK_HORIZONS,
  WATER_PARAMETERS,
  buildWaterAiRecommendations,
  computeLocalWaterV3,
  type AnomalyStatus,
  type RiskHorizon,
  type RiskLevel,
  type WaterAiEngine,
  type WaterAnomalyReport,
  type WaterParameter,
  type WaterParameterThreshold,
  type WaterRiskReport,
} from '@/lib/ai/waterV3';
import type { NormalizedReading } from '@/lib/types/pools';

export interface WaterAiDiagnosticsCardProps {
  loading: boolean;
  error?: string | null;
  aiEngine: WaterAiEngine | null;
  anomaly: WaterAnomalyReport | null;
  risk: WaterRiskReport | null;
  recommendations: Array<{ title: string; action: string; severity: string }>;
  onRefresh: () => void;
  variant?: 'mobile' | 'desktop';
  footerAction?: React.ReactNode;
  isSeededDemo?: boolean;
  liveReadings?: NormalizedReading[];
  pondId?: string;
  pondName?: string;
}

const ANOMALY_BADGE: Record<
  AnomalyStatus,
  { label: string; className: string }
> = {
  normal: {
    label: 'Normal',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  warning: {
    label: 'Peringatan',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  anomaly: {
    label: 'Anomali',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  invalid_data: {
    label: 'Data Tidak Valid',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
  insufficient_data: {
    label: 'Belum Ada Data',
    className: 'bg-slate-100 text-slate-600 border-slate-200',
  },
};

const RISK_STYLE: Record<
  RiskLevel,
  { label: string; badge: string; bar: string; card: string }
> = {
  low: {
    label: 'Rendah',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bar: 'bg-emerald-500',
    card: 'bg-emerald-50/50 border-emerald-200',
  },
  moderate: {
    label: 'Sedang',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bar: 'bg-amber-500',
    card: 'bg-amber-50/50 border-amber-200',
  },
  high: {
    label: 'Tinggi',
    badge: 'bg-rose-50 text-rose-700 border-rose-200',
    bar: 'bg-rose-500',
    card: 'bg-rose-50/50 border-rose-200',
  },
};

function formatSensorValue(param: WaterParameter, value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '—';
  switch (param) {
    case 'ph':
      return value.toFixed(2);
    case 'temperature':
      return `${value.toFixed(1)} °C`;
    case 'turbidity':
      return `${value.toFixed(1)} NTU`;
    case 'tds':
      return `${Math.round(value)} ppm`;
  }
}

function formatThresholdRange(t: WaterParameterThreshold | null): string {
  if (!t) return '';
  if (t.minimum !== null && t.maximum !== null) {
    return `${t.minimum}–${t.maximum} ${t.unit}`;
  }
  if (t.maximum !== null) return `≤ ${t.maximum} ${t.unit}`;
  if (t.minimum !== null) return `≥ ${t.minimum} ${t.unit}`;
  return '';
}

export default function WaterAiDiagnosticsCard({
  loading,
  error,
  aiEngine,
  anomaly,
  risk,
  recommendations,
  onRefresh,
  variant = 'mobile',
  footerAction,
  isSeededDemo = false,
  liveReadings = [],
  pondId = 'demo-pond',
  pondName = 'Kolam',
}: WaterAiDiagnosticsCardProps) {
  const [selectedHorizon, setSelectedHorizon] = useState<RiskHorizon>(30);
  const [scenarioState, setScenarioState] = useState<{
    pondId: string;
    scenario: ExpoScenarioId;
  }>({ pondId, scenario: 'live' });
  const isDesktop = variant === 'desktop';

  const activeScenario: ExpoScenarioId =
    isSeededDemo && scenarioState.pondId === pondId ? scenarioState.scenario : 'live';

  const simulated = useMemo(() => {
    if (!isSeededDemo || activeScenario === 'live') {
      return null;
    }
    const lastTs = liveReadings[liveReadings.length - 1]?.timestamp;
    const parsedTs = lastTs ? Date.parse(lastTs) : NaN;
    const refMs = Number.isFinite(parsedTs)
      ? parsedTs
      : Date.UTC(2026, 11, 17, 12, 0, 0);
    const simReadings = buildExpoScenarioReadings(
      liveReadings,
      pondId,
      activeScenario,
      refMs
    );
    const result = computeLocalWaterV3(simReadings, null, refMs);
    return {
      anomaly: result.anomaly,
      risk: result.risk,
      recommendations: buildWaterAiRecommendations(result, pondName),
    };
  }, [isSeededDemo, activeScenario, liveReadings, pondId, pondName]);

  const activeAnomaly = simulated ? simulated.anomaly : anomaly;
  const activeRisk = simulated ? simulated.risk : risk;
  const activeRecommendations = simulated ? simulated.recommendations : recommendations;

  const overallBadge = activeAnomaly
    ? ANOMALY_BADGE[activeAnomaly.status]
    : ANOMALY_BADGE.insufficient_data;
  const overallRisk = activeRisk?.overallByHorizon?.[selectedHorizon] ?? null;
  const overallRiskStyle = overallRisk?.riskLevel
    ? RISK_STYLE[overallRisk.riskLevel]
    : null;

  const dataQualityLabel =
    activeAnomaly?.dataQuality === 'VALID'
      ? 'Data Realtime Valid'
      : activeAnomaly?.dataQuality === 'STALE'
      ? 'Data >10m lalu'
      : 'Belum ada histori';

  const handleSelectScenario = (scenario: ExpoScenarioId) => {
    setScenarioState({
      pondId,
      scenario,
    });
  };

  return (
    <div
      className={
        isDesktop
          ? 'bg-white border border-[#e7eff4] rounded-2xl p-5 space-y-4'
          : 'bg-gradient-to-br from-white to-[#f0f8ff] border border-[#b8ddf2] rounded-[12px] p-3.5 shadow-xs space-y-3'
      }
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={
              isDesktop
                ? 'size-8 rounded-lg bg-[#00629b] text-white flex items-center justify-center shrink-0'
                : 'size-6 rounded-md bg-[#00629b] text-white flex items-center justify-center shrink-0'
            }
          >
            <Sparkles className={isDesktop ? 'size-4' : 'size-3.5'} />
          </div>
          <div className="min-w-0">
            <h2
              className={
                isDesktop
                  ? 'text-[16px] font-bold text-[#173251]'
                  : 'text-[13px] font-bold text-[#173251]'
              }
            >
              Deteksi Anomali &amp; Indikator Risiko AI
            </h2>
            <p className="text-[10px] text-[#64748b] truncate">
              Water V3 · Model A (Anomali) &amp; Model C (Risiko 30/60/120m)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${
              aiEngine === 'LIVE_WATER_V3'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-sky-50 text-[#00629b] border-sky-200'
            }`}
          >
            <Cpu className="size-3" />
            {aiEngine === 'LIVE_WATER_V3' ? 'Live Water V3' : 'Water AI v3'}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label="Muat ulang diagnosis AI"
            className="p-1.5 rounded-lg text-[#00629b] hover:bg-[#e2f3fc] transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Seeded Expo Scenario Simulator Bar */}
      {isSeededDemo && (
        <div className="rounded-xl border border-[#cce4f4] bg-[#f4fafe] p-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10.5px] font-bold text-[#00629b] inline-flex items-center gap-1">
              <FlaskConical className="size-3.5" />
              Mode Uji Skenario AI (Expo)
            </span>
            <span className="text-[9.5px] text-[#64748b]">
              {EXPO_SCENARIOS.find((s) => s.id === activeScenario)?.hint}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {EXPO_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(sc.id)}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold border transition cursor-pointer ${
                  activeScenario === sc.id
                    ? 'bg-[#00629b] text-white border-[#00629b]'
                    : 'bg-white text-[#173251] border-[#cbd5e1] hover:border-[#00629b]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
          {activeScenario !== 'live' && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10.5px] text-amber-900">
              <span>
                Simulasi Uji AI aktif di atas baseline data IoT kolam ini.
              </span>
              <button
                type="button"
                onClick={() => handleSelectScenario('live')}
                className="font-bold underline shrink-0 cursor-pointer"
              >
                Kembali ke IoT Live
              </button>
            </div>
          )}
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 flex items-center justify-between gap-2 text-[11px] text-rose-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={onRefresh}
            className="font-bold underline shrink-0 cursor-pointer"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !activeAnomaly && (
        <div className="space-y-2.5 animate-pulse">
          <div className="h-20 rounded-xl bg-slate-100" />
          <div className="h-28 rounded-xl bg-slate-100" />
        </div>
      )}

      {/* Model A — Anomaly Detection */}
      {activeAnomaly && (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Activity className="size-3.5 text-[#00629b]" />
              <span className="text-[12px] font-bold text-[#173251]">
                Model A · Deteksi Anomali Sensor
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-medium">
                {dataQualityLabel}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${overallBadge.className}`}
              >
                {overallBadge.label}
              </span>
            </div>
          </div>

          <div
            className={
              isDesktop
                ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5'
                : 'grid grid-cols-2 gap-2'
            }
          >
            {WATER_PARAMETERS.map((param) => {
              const info = activeAnomaly.parameters[param];
              const badge = ANOMALY_BADGE[info.status];
              return (
                <div
                  key={param}
                  className="rounded-lg border border-[#e7eff4] bg-[#f8fafc] p-2.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-bold text-[#173251]">
                      {PARAMETER_LABELS[param]}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-[14px] font-extrabold text-[#173251]">
                    {formatSensorValue(param, info.value)}
                  </p>
                  <p className="text-[10px] text-[#64748b] leading-snug">
                    {info.summary}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Model C — Risk Indicator */}
      {activeRisk && (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <ShieldAlert className="size-3.5 text-[#00629b]" />
              <span className="text-[12px] font-bold text-[#173251]">
                Model C · Indikator Risiko (0–100)
              </span>
            </div>

            <div className="inline-flex rounded-lg bg-[#f1f5f9] p-0.5">
              {RISK_HORIZONS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setSelectedHorizon(h)}
                  className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                    selectedHorizon === h
                      ? 'bg-[#00629b] text-white shadow-xs'
                      : 'text-[#64748b] hover:text-[#173251]'
                  }`}
                >
                  +{h}m
                </button>
              ))}
            </div>
          </div>

          {/* Overall Risk Banner */}
          <div
            className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${
              overallRiskStyle
                ? overallRiskStyle.card
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div>
              <p className="text-[10px] font-semibold text-[#64748b]">
                Indikator Risiko Keseluruhan (+{selectedHorizon} menit)
              </p>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="text-[22px] font-extrabold text-[#173251]">
                  {overallRisk?.riskScore !== null &&
                  overallRisk?.riskScore !== undefined
                    ? `${Math.round(overallRisk.riskScore)}/100`
                    : '—'}
                </span>
                {overallRiskStyle && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${overallRiskStyle.badge}`}
                  >
                    {overallRiskStyle.label}
                  </span>
                )}
                {overallRisk?.activeViolation && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white inline-flex items-center gap-1">
                    <AlertTriangle className="size-3" />
                    Pelanggaran Aktif
                  </span>
                )}
              </div>
            </div>

            <div className="text-right text-[10px] text-[#475569] space-y-0.5">
              <p>
                Cakupan:{' '}
                <span className="font-bold text-[#173251]">
                  {overallRisk?.coverage.length ?? 0}/4 sensor
                </span>
              </p>
              {overallRisk?.highestContributingParameter && (
                <p>
                  Kontributor utama:{' '}
                  <span className="font-bold text-[#173251]">
                    {PARAMETER_LABELS[overallRisk.highestContributingParameter]}
                  </span>
                </p>
              )}
            </div>
          </div>

          {/* Per-parameter risk bars */}
          <div
            className={
              isDesktop ? 'grid grid-cols-1 md:grid-cols-2 gap-2.5' : 'space-y-2'
            }
          >
            {WATER_PARAMETERS.map((param) => {
              const target = activeRisk.byParameter[param][selectedHorizon];
              const score = target.riskScore;
              const style = target.riskLevel
                ? RISK_STYLE[target.riskLevel]
                : null;
              const thresholdLabel = formatThresholdRange(
                target.threshold ?? activeRisk.thresholds[param]
              );
              const barPct =
                score !== null ? Math.min(100, Math.max(0, score)) : 0;

              return (
                <div
                  key={param}
                  className="rounded-lg border border-[#e7eff4] bg-[#f8fafc] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div>
                      <span className="font-bold text-[#173251]">
                        {PARAMETER_LABELS[param]}
                      </span>
                      {thresholdLabel && (
                        <span className="ml-1.5 text-[10px] text-[#64748b]">
                          ({thresholdLabel})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-extrabold text-[#173251]">
                        {score !== null ? `${Math.round(score)}/100` : '—'}
                      </span>
                      {style && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${style.badge}`}
                        >
                          {style.label}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        style ? style.bar : 'bg-slate-300'
                      }`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Action recommendations */}
      {activeRecommendations.length > 0 && (
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold text-[#173251] block">
            Ringkasan &amp; Tindakan Disarankan:
          </span>
          {activeRecommendations.map((rec, i) => (
            <div
              key={i}
              className={`p-2.5 rounded-lg text-[11px] border flex items-start gap-2 ${
                rec.severity === 'Kritis'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : rec.severity === 'Perhatian'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              <CheckCircle2 className="size-3.5 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">{rec.title}: </span>
                <span>{rec.action}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {footerAction}

      <p className="text-[10px] text-[#64748b] leading-snug">
        Catatan: Indikator risiko heuristik (0–100, eksperimental), bukan probabilitas kematian ikan.
      </p>
    </div>
  );
}
