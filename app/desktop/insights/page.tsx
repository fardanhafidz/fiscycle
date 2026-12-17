'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { extractPondReadingsForAi } from '@/lib/ai/expoDemo';
import {
  PARAMETER_LABELS,
  computeLocalWaterV3,
  type AnomalyStatus,
  type RiskLevel,
} from '@/lib/ai/waterV3';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

const ANOMALY_BADGE: Record<AnomalyStatus, { text: string; cls: string }> = {
  normal: { text: 'Normal', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  warning: { text: 'Peringatan', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  anomaly: { text: 'Anomali', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  invalid_data: { text: 'Data Tidak Valid', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  insufficient_data: { text: 'Belum Ada Data', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const RISK_BADGE: Record<RiskLevel, { text: string; cls: string }> = {
  low: { text: 'Rendah', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  moderate: { text: 'Sedang', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  high: { text: 'Tinggi', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export default function DesktopInsightsPage() {
  const { ponds, resolvePondAlert } = useMitraStore();
  const alerts = ponds.filter((p) => p.status === 'Kritis' || p.status === 'Perhatian');

  const diagnosticsByPond = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeLocalWaterV3>>();
    for (const pond of alerts) {
      const readings = extractPondReadingsForAi(pond);
      const latestIso = readings[readings.length - 1]?.timestamp;
      const refMs = latestIso ? Date.parse(latestIso) : Date.UTC(2026, 11, 17, 12, 0, 0);
      map.set(
        pond.id,
        computeLocalWaterV3(readings, null, Number.isFinite(refMs) ? refMs : undefined)
      );
    }
    return map;
  }, [alerts]);

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Insight & Rekomendasi AI"
        subtitle={`${alerts.length} kolam memerlukan perhatian kualitas air`}
        breadcrumb="Analitik / Insight AI"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-4">
        {alerts.length === 0 ? (
          <div className="bg-[#e6f7f4] border border-[#99f6e4] rounded-2xl p-6 flex items-center gap-3">
            <CheckCircle2 className="size-6 text-[#0d9488]" />
            <div>
              <p className="text-[15px] font-bold text-[#0f172a]">Semua Kolam Kondisi Optimal</p>
              <p className="text-[12px] text-[#475569]">Tidak ada peringatan aktif pada telemetri sensor Anda.</p>
            </div>
          </div>
        ) : (
          alerts.map((pond) => {
            const diag = diagnosticsByPond.get(pond.id);
            const anomalyBadge = diag
              ? ANOMALY_BADGE[diag.anomaly.status]
              : ANOMALY_BADGE.insufficient_data;
            const r30 = diag?.risk.overallByHorizon[30] ?? null;
            const r120 = diag?.risk.overallByHorizon[120] ?? null;
            const risk30Badge = r30?.riskLevel ? RISK_BADGE[r30.riskLevel] : null;

            return (
              <div
                key={pond.id}
                className="bg-white border border-[#e7eff4] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Sparkles className="size-4 text-[#00629b]" />
                    <h2 className="text-[15px] font-bold">
                      {pond.name} ({pond.species}) · {pond.status}
                    </h2>
                    <span
                      className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${anomalyBadge.cls}`}
                    >
                      Anomali: {anomalyBadge.text}
                    </span>
                    {risk30Badge && r30?.riskScore != null && (
                      <span
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full border ${risk30Badge.cls}`}
                      >
                        Risiko +30m: {Math.round(r30.riskScore)}/100 ({risk30Badge.text})
                      </span>
                    )}
                    {r30?.activeViolation && (
                      <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white inline-flex items-center gap-1">
                        <AlertTriangle className="size-3" />
                        Pelanggaran Aktif
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#64748b]">
                    pH {formatReading(pond.telemetry.ph, 2)} · Suhu {formatReading(pond.telemetry.temperatureC, 1)}°C · Kekeruhan {formatReading(pond.telemetry.turbidityNtu, 1)} NTU · TDS{' '}
                    {pond.telemetry.tdsPpm != null ? `${Math.round(pond.telemetry.tdsPpm)} ppm` : '—'}
                    {r120?.riskScore != null ? ` · Risiko +120m: ${Math.round(r120.riskScore)}/100` : ''}
                    {r30?.highestContributingParameter
                      ? ` · Utama: ${PARAMETER_LABELS[r30.highestContributingParameter]}`
                      : ''}
                  </p>
                  <p className="text-[12px] text-[#173251]">
                    {diag?.anomaly.activeIssues[0] ||
                      pond.activeInsight?.summary ||
                      pond.sensor?.issues?.join(' · ') ||
                      'Periksa kualitas air dan sirkulasi kincir.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/desktop/ponds/${pond.id}`}
                    className="h-9 px-4 rounded-xl bg-white border border-[#00629b] text-[#00629b] text-[12px] font-bold inline-flex items-center"
                  >
                    Analisis AI
                  </Link>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await resolvePondAlert(pond.id);
                        toast.success(`${pond.name} ditandai ditangani!`);
                      } catch {
                        toast.error('Gagal memperbarui status kolam.');
                      }
                    }}
                    className="h-9 px-4 rounded-xl bg-[#00629b] text-white text-[12px] font-bold cursor-pointer"
                  >
                    Tandai Ditangani
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
