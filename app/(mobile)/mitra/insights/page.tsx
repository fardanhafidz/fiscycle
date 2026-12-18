'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  CheckCircle2,
  Droplets,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import { extractPondReadingsForAi } from '@/lib/ai/expoDemo';
import {
  PARAMETER_LABELS,
  computeLocalWaterV3,
  type RiskHorizon,
} from '@/lib/ai/waterV3';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

type InsightFilter = 'semua' | 'kritis' | 'perhatian';

export default function MitraInsightsPage() {
  const ponds = useMitraStore((s) => s.ponds);
  const resolvePondAlert = useMitraStore((s) => s.resolvePondAlert);

  const [filter, setFilter] = useState<InsightFilter>('semua');
  const [horizon, setHorizon] = useState<RiskHorizon>(30);

  const diagnosticsByPond = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeLocalWaterV3>>();
    for (const pond of ponds) {
      const readings = extractPondReadingsForAi(pond);
      const latestIso = readings[readings.length - 1]?.timestamp;
      const refMs = latestIso ? Date.parse(latestIso) : Date.UTC(2026, 11, 17, 12, 0, 0);
      map.set(
        pond.id,
        computeLocalWaterV3(
          readings,
          null,
          Number.isFinite(refMs) ? refMs : undefined
        )
      );
    }
    return map;
  }, [ponds]);

  const alertPonds = useMemo(
    () => ponds.filter((p) => p.status === 'Kritis' || p.status === 'Perhatian'),
    [ponds]
  );

  const criticalCount = useMemo(
    () => alertPonds.filter((p) => p.status === 'Kritis').length,
    [alertPonds]
  );

  const warningCount = useMemo(
    () => alertPonds.filter((p) => p.status === 'Perhatian').length,
    [alertPonds]
  );

  const criticalPonds = useMemo(() => {
    if (filter === 'perhatian') return [];
    return alertPonds.filter((p) => p.status === 'Kritis');
  }, [alertPonds, filter]);

  const warningPonds = useMemo(() => {
    if (filter === 'kritis') return [];
    return alertPonds.filter((p) => p.status === 'Perhatian');
  }, [alertPonds, filter]);

  const handleResolve = async (pondId: string, pondName: string) => {
    try {
      await resolvePondAlert(pondId);
      toast.success(`Rekomendasi diterapkan pada ${pondName}`, {
        description: 'Status kolam diperbarui di database.',
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal memperbarui status.'
      );
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen pb-8">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] grid grid-cols-12 items-center px-4 pt-[14px] pb-[15px] sticky top-0 z-20">
        <div className="col-span-2">
          <Link
            href="/mitra/dashboard"
            aria-label="Kembali ke Beranda"
            className="size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Insight &amp; Rekomendasi
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Tablist - Filter insight */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setFilter('semua')}
            className={`h-[32px] px-[14px] rounded-full text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
              filter === 'semua'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Semua ({alertPonds.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('kritis')}
            className={`h-[32px] px-[15px] rounded-full text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
              filter === 'kritis'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Kritis{criticalCount > 0 ? ` (${criticalCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => setFilter('perhatian')}
            className={`h-[32px] px-[15px] rounded-full text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
              filter === 'perhatian'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Perhatian{warningCount > 0 ? ` (${warningCount})` : ''}
          </button>
        </div>

        {criticalPonds.length === 0 && warningPonds.length === 0 ? (
          <div className="bg-[#e6f7f4] border border-[#0d9488] rounded-[16px] p-4 flex items-center gap-3">
            <div className="size-10 rounded-full bg-[#0d9488] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-[#0f172a]">
                Semua Parameter Air Aman
              </p>
              <p className="text-[12px] text-[#64748b]">
                Tidak ada anomali pH, suhu, kekeruhan, atau TDS pada kolam aktif Anda.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Critical Insight Cards */}
            {criticalPonds.map((pond) => {
              const diag = diagnosticsByPond.get(pond.id);
              const selectedRisk = diag?.risk.overallByHorizon[horizon] ?? null;
              const highestParam = selectedRisk?.highestContributingParameter;
              const issuesList =
                diag?.anomaly.activeIssues.length
                  ? diag.anomaly.activeIssues
                  : pond.sensor?.issues ?? [];

              return (
                <article
                  key={pond.id}
                  className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-3"
                >
                  {/* Clean Photo + Real Telemetry Badges */}
                  <div className="aspect-video bg-[#ebf5fa] rounded-[12px] relative overflow-hidden">
                    <img
                      src={pond.imageUrl || '/images/pond-1.jpg'}
                      alt={pond.name}
                      className="size-full object-cover"
                    />
                    <span className="absolute left-[10px] bottom-[10px] bg-[#fee2e2] border border-[#dc2626] rounded-full px-[11px] py-[3px] inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0f172a]">
                      <span className="size-[6px] rounded-full bg-[#dc2626]" />
                      <span>
                        pH {formatReading(pond.telemetry.ph, 2)} •{' '}
                        {pond.telemetry.turbidityNtu != null
                          ? `${formatReading(pond.telemetry.turbidityNtu, 1)} NTU`
                          : pond.status}
                      </span>
                    </span>
                    <span className="absolute right-[10px] bottom-[10px] bg-[#ebf5fa] border border-[#0284c7]/40 rounded-full px-[9px] py-[3px] text-[11px] font-medium text-[#0f172a]">
                      {pond.telemetry.temperatureC != null
                        ? `${formatReading(pond.telemetry.temperatureC, 1)}°C`
                        : 'Live'}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
                      {pond.activeInsight?.title ??
                        `${pond.name} • Peringatan Kualitas Air`}
                    </h2>
                    <p className="text-[13px] leading-[18px] text-[#64748b] mt-1">
                      Indikator risiko AI V3 (
                      {highestParam ? PARAMETER_LABELS[highestParam] : 'Kualitas Air'}):
                    </p>
                  </div>

                  {/* Real Water V3 Risk Horizon Pills */}
                  <div className="flex items-center gap-[6px]">
                    {([30, 60, 120] as RiskHorizon[]).map((h) => {
                      const active = horizon === h;
                      const score = diag?.risk.overallByHorizon[h]?.riskScore;
                      return (
                        <button
                          key={h}
                          type="button"
                          onClick={() => setHorizon(h)}
                          className={`h-[32px] px-[10px] rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#0f172a] text-white'
                              : 'bg-[#f8fafc] border border-[#e2e8f0] text-[#0f172a]'
                          }`}
                        >
                          +{h}m • {score != null ? `${Math.round(score)}/100` : '—'}
                        </button>
                      );
                    })}
                  </div>

                  {/* Issue / Impact Box */}
                  <div className="bg-[#fee2e2]/60 rounded-[12px] px-3 py-2 flex flex-col gap-0.5">
                    <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                      Temuan Sensor Saat Ini
                    </p>
                    <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                      {pond.activeInsight?.summary ??
                        (issuesList.length > 0
                          ? issuesList.join(' • ')
                          : 'Terdeteksi deviasi parameter air di luar rentang target.')}
                    </p>
                  </div>

                  {/* Water Quality Action List */}
                  <div className="flex flex-col gap-[6px]">
                    {pond.activeInsight?.recommendedActions?.length ? (
                      pond.activeInsight.recommendedActions.slice(0, 2).map((act, idx) => (
                        <div
                          key={act}
                          className="flex items-center gap-2 text-[13px] leading-[18px] text-[#0f172a]"
                        >
                          {idx === 0 ? (
                            <Droplets className="size-4 text-[#0c6b98] shrink-0" />
                          ) : (
                            <Activity className="size-4 text-[#0c6b98] shrink-0" />
                          )}
                          <span>{act}</span>
                        </div>
                      ))
                    ) : (
                      <>
                        <div className="flex items-center gap-2 text-[13px] leading-[18px] text-[#0f172a]">
                          <Droplets className="size-4 text-[#0c6b98] shrink-0" />
                          <span>1. Periksa kondisi probe sensor &amp; sirkulasi air kolam</span>
                        </div>
                        <div className="flex items-center gap-2 text-[13px] leading-[18px] text-[#0f172a]">
                          <Activity className="size-4 text-[#0c6b98] shrink-0" />
                          <span>2. Pantau kestabilan pH, suhu, kekeruhan &amp; TDS 30 menit ke depan</span>
                        </div>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleResolve(pond.id, pond.name)}
                    className="bg-[#0c6b98] hover:bg-[#09557a] h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="size-[18px]" />
                    <span>Tandai Ditangani</span>
                  </button>
                </article>
              );
            })}

            {/* Warning Row Cards */}
            {warningPonds.map((pond) => {
              const diag = diagnosticsByPond.get(pond.id);
              const warnSummary =
                diag?.anomaly.activeIssues[0] ??
                pond.sensor?.issues[0] ??
                `Suhu ${
                  pond.telemetry.temperatureC != null
                    ? `${formatReading(pond.telemetry.temperatureC, 1)}°C`
                    : '—'
                } • Kekeruhan ${
                  pond.telemetry.turbidityNtu != null
                    ? `${formatReading(pond.telemetry.turbidityNtu, 1)} NTU`
                    : '—'
                }`;

              return (
                <article
                  key={pond.id}
                  onClick={() => handleResolve(pond.id, pond.name)}
                  className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-1 hover:border-[#0c6b98]/40 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
                      {pond.name} • pH {formatReading(pond.telemetry.ph, 2)}
                    </h3>
                    <span className="text-[11px] font-medium leading-[16px] text-[#d97706] shrink-0">
                      Perhatian
                    </span>
                  </div>
                  <p className="text-[13px] leading-[18px] text-[#64748b]">
                    {warnSummary}
                  </p>
                </article>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
