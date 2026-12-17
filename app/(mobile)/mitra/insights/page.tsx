'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AlertTriangle, ChevronLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { extractPondReadingsForAi } from '@/lib/ai/expoDemo';
import {
  PARAMETER_LABELS,
  computeLocalWaterV3,
  type AnomalyStatus,
  type RiskHorizon,
  type RiskLevel,
} from '@/lib/ai/waterV3';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

type InsightFilter = 'semua' | 'kritis' | 'perhatian';

const ANOMALY_LABEL: Record<AnomalyStatus, { text: string; cls: string }> = {
  normal: { text: 'Normal', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  warning: { text: 'Peringatan', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  anomaly: { text: 'Anomali', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  invalid_data: { text: 'Data Tidak Valid', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  insufficient_data: { text: 'Belum Ada Data', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const RISK_LABEL: Record<RiskLevel, { text: string; cls: string }> = {
  low: { text: 'Rendah', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  moderate: { text: 'Sedang', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  high: { text: 'Tinggi', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function MitraInsightsPage() {
  const { ponds, resolvePondAlert } = useMitraStore();
  const [filter, setFilter] = useState<InsightFilter>('semua');
  const [horizon, setHorizon] = useState<RiskHorizon>(30);

  const diagnosticsByPond = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeLocalWaterV3>>();
    for (const pond of ponds) {
      const readings = extractPondReadingsForAi(pond);
      const latestIso = readings[readings.length - 1]?.timestamp;
      const refMs = latestIso ? Date.parse(latestIso) : Date.UTC(2026, 11, 17, 12, 0, 0);
      map.set(pond.id, computeLocalWaterV3(readings, null, Number.isFinite(refMs) ? refMs : undefined));
    }
    return map;
  }, [ponds]);

  const alertPonds = ponds.filter(
    (p) => p.status === 'Kritis' || p.status === 'Perhatian'
  );

  const filteredPonds = alertPonds.filter((p) => {
    if (filter === 'kritis') return p.status === 'Kritis';
    if (filter === 'perhatian') return p.status === 'Perhatian';
    return true;
  });

  const criticalCount = alertPonds.filter((p) => p.status === 'Kritis').length;
  const warningCount = alertPonds.filter((p) => p.status === 'Perhatian').length;

  const handleResolve = async (pondId: string, pondName: string) => {
    try {
      await resolvePondAlert(pondId);
      toast.success(`Rekomendasi AI diterapkan pada ${pondName}`, {
        description: 'Status kolam diperbarui ke Baik di database.',
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui status.');
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header (Figma 437:3452) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 py-3.5 grid grid-cols-12 items-center sticky top-0 z-30">
        <div className="col-span-2">
          <Link
            href="/mitra/dashboard"
            aria-label="Kembali ke Beranda"
            className="size-9 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold text-[#0f172a]">
          Insight &amp; Rekomendasi
        </h1>
        <div className="col-span-2" />
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* Filter Tabs (Figma 437:3460) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setFilter('semua')}
            className={`h-8 px-3.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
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
            className={`h-8 px-3.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
              filter === 'kritis'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Kritis ({criticalCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('perhatian')}
            className={`h-8 px-3.5 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
              filter === 'perhatian'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Perhatian ({warningCount})
          </button>
        </div>

        {/* Critical / Warning Insight Cards */}
        {filteredPonds.length === 0 ? (
          <div className="bg-[#e6f7f4] border border-[#69caaa] rounded-2xl p-5 flex items-center gap-3">
            <div className="size-10 rounded-full bg-[#0d9488] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-[#0f172a]">
                Semua Anomali Telah Ditangani
              </p>
              <p className="text-[12px] text-[#64748b]">
                Tidak ada peringatan kritis atau perhatian pada kolam aktif Anda.
              </p>
            </div>
          </div>
        ) : (
          filteredPonds.map((pond) => {
            const isCrit = pond.status === 'Kritis';
            const diag = diagnosticsByPond.get(pond.id);
            const anomalyBadge = diag
              ? ANOMALY_LABEL[diag.anomaly.status]
              : ANOMALY_LABEL.insufficient_data;
            const horizonRisk = diag?.risk.overallByHorizon[horizon] ?? null;
            const riskBadge = horizonRisk?.riskLevel
              ? RISK_LABEL[horizonRisk.riskLevel]
              : null;
            return (
              <article
                key={pond.id}
                className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 flex flex-col gap-3"
              >
                <div className="aspect-video relative rounded-xl overflow-hidden bg-[#ebf5fa]">
                  <Image
                    src={pond.imageUrl || '/images/pond-2.jpg'}
                    alt={pond.name}
                    fill
                    className="object-cover"
                    sizes="360px"
                  />
                  <div
                    className={`absolute bottom-2.5 left-2.5 rounded-full px-3 py-0.5 border inline-flex items-center gap-1.5 ${
                      isCrit
                        ? 'bg-[#fee2e2] border-[#dc2626]'
                        : 'bg-[#fef3c7] border-[#d97706]'
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        isCrit ? 'bg-[#dc2626]' : 'bg-[#d97706]'
                      }`}
                    />
                    <span className="text-[11px] font-medium text-[#0f172a]">
                      {pond.telemetry.dissolvedOxygenMgL != null
                        ? `DO ${formatReading(pond.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                        : `pH ${formatReading(pond.telemetry.ph, 1)} • ${formatReading(pond.telemetry.temperatureC, 1)}°C`}{' '}
                      • {pond.status}
                    </span>
                  </div>

                  <span className="absolute bottom-2.5 right-2.5 bg-[#ebf5fa] border border-[#0284c7]/40 rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[#0f172a]">
                    {(() => {
                      const ts = pond.sensor?.readings?.[0]?.timestamp || pond.telemetry.recordedAt;
                      return ts
                        ? new Date(ts).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'Live';
                    })()}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-[14px] font-semibold text-[#0f172a]">
                    {pond.name} • {pond.status}
                  </h2>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${anomalyBadge.cls}`}
                  >
                    Model A: {anomalyBadge.text}
                  </span>
                </div>

                <p className="text-[13px] text-[#64748b] leading-[18px]">
                  {diag?.anomaly.activeIssues[0] ||
                    pond.activeInsight?.summary ||
                    (pond.sensor?.issues?.length
                      ? pond.sensor.issues.join(' · ')
                      : 'Parameter air memerlukan penyesuaian pakan & sirkulasi.')}
                </p>

                {/* Horizon Selector */}
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { key: 30, label: '+30 Menit' },
                      { key: 60, label: '+60 Menit' },
                      { key: 120, label: '+120 Menit' },
                    ] as const
                  ).map((h) => (
                    <button
                      key={h.key}
                      type="button"
                      onClick={() => setHorizon(h.key)}
                      className={`h-8 px-3 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                        horizon === h.key
                          ? 'bg-[#0f172a] text-white'
                          : 'bg-[#f8fafc] border border-[#e2e8f0] text-[#0f172a]'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>

                {/* Telemetry & Risk Summary Box */}
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 py-2.5 flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold text-[#0f172a]">
                      Indikator Risiko (+{horizon}m):{' '}
                      <span className="font-extrabold">
                        {horizonRisk?.riskScore != null
                          ? `${Math.round(horizonRisk.riskScore)}/100`
                          : '—'}
                      </span>
                    </p>
                    <div className="flex items-center gap-1.5">
                      {riskBadge && (
                        <span
                          className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${riskBadge.cls}`}
                        >
                          {riskBadge.text}
                        </span>
                      )}
                      {horizonRisk?.activeViolation && (
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white inline-flex items-center gap-1">
                          <AlertTriangle className="size-2.5" />
                          Pelanggaran Aktif
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] font-medium text-[#475569] leading-[16px]">
                    pH {formatReading(pond.telemetry.ph, 2)} • Suhu {formatReading(pond.telemetry.temperatureC, 1)}°C • Kekeruhan {formatReading(pond.telemetry.turbidityNtu, 1)} NTU • TDS{' '}
                    {pond.telemetry.tdsPpm != null ? `${Math.round(pond.telemetry.tdsPpm)} ppm` : '—'}
                  </p>
                  {horizonRisk?.highestContributingParameter && (
                    <p className="text-[10.5px] text-[#0c6b98] font-medium">
                      Kontributor utama: {PARAMETER_LABELS[horizonRisk.highestContributingParameter]}
                    </p>
                  )}
                </div>

                {/* Action Steps */}
                <ul className="flex flex-col gap-1.5 text-[13px] text-[#0f172a]">
                  <li className="flex items-center gap-2">
                    <Sparkles className="size-4 text-[#0c6b98] shrink-0" />
                    <span>1. Periksa sirkulasi air &amp; sumber kekeruhan/suhu kolam</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-[#0d9488] shrink-0" />
                    <span>2. Buka analisis AI lengkap untuk proyeksi {horizon} menit</span>
                  </li>
                </ul>

                <div className="flex gap-2">
                  <Link
                    href={`/mitra/ponds/${pond.id}`}
                    className="flex-1 h-11 rounded-full bg-white border border-[#0c6b98] text-[#0c6b98] text-[13px] font-semibold flex items-center justify-center"
                  >
                    Buka Analisis AI
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleResolve(pond.id, pond.name)}
                    className="flex-1 h-11 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="size-4" />
                    <span>Tandai Ditangani</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
