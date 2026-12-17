'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, ChevronLeft } from 'lucide-react';
import { toast } from 'sonner';
import WaterAiDiagnosticsCard from '@/components/ai/WaterAiDiagnosticsCard';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import type {
  WaterAiEngine,
  WaterAnomalyReport,
  WaterRiskReport,
} from '@/lib/ai/waterV3';
import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';
import { isSeededDemoAccount } from '@/lib/seededAccount';
import { formatReading } from '@/lib/format';

export default function DesktopPondDetailPage() {
  const params = useParams<{ pondId: string }>();
  const pondId = params?.pondId || '';
  const currentUser = useAuthStore((s) => s.currentUser);
  const { farm, ponds, resolvePondAlert } = useMitraStore();
  const pond = ponds.find((p) => p.id === pondId);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiEngine, setAiEngine] = useState<WaterAiEngine | null>(null);
  const [aiAnomaly, setAiAnomaly] = useState<WaterAnomalyReport | null>(null);
  const [aiRisk, setAiRisk] = useState<WaterRiskReport | null>(null);
  const [recommendations, setRecommendations] = useState<
    Array<{ title: string; action: string; severity: string }>
  >([]);

  const fetchDiagnostics = async (signal?: AbortSignal) => {
    if (!pond || signal?.aborted) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const q = new URLSearchParams();
      if (pond.telemetry.ph != null) q.set('ph', String(pond.telemetry.ph));
      if (pond.telemetry.temperatureC != null) {
        q.set('temperatureC', String(pond.telemetry.temperatureC));
      }
      if (pond.telemetry.turbidityNtu != null) {
        q.set('turbidityNtu', String(pond.telemetry.turbidityNtu));
      }
      if (pond.telemetry.tdsPpm != null) {
        q.set('tdsPpm', String(pond.telemetry.tdsPpm));
      }
      if (pond.telemetry.dissolvedOxygenMgL != null) {
        q.set('doMgL', String(pond.telemetry.dissolvedOxygenMgL));
      }
      const qs = q.toString();
      const res = await fetch(
        `/api/ai/recommend/${pond.id}${qs ? `?${qs}` : ''}`,
        { signal }
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setAiEngine(data.aiEngine ?? null);
      setAiAnomaly(data.anomaly ?? null);
      setAiRisk(data.risk ?? null);
      setRecommendations(
        Array.isArray(data.recommendations) ? data.recommendations : []
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setAiError('Gagal memuat analisis anomali & risiko AI.');
    } finally {
      if (!signal?.aborted) {
        setAiLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!pond) return;
    const controller = new AbortController();
    const micro = Promise.resolve().then(() =>
      fetchDiagnostics(controller.signal)
    );
    void micro;
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    pond?.id,
    pond?.telemetry.recordedAt,
    pond?.telemetry.ph,
    pond?.telemetry.temperatureC,
    pond?.telemetry.turbidityNtu,
    pond?.telemetry.tdsPpm,
  ]);

  if (!pond) {
    return (
      <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
        <DesktopTopBar title="Detail Kolam" breadcrumb="Operasional / Kolam" />
        <div className="p-8 text-center space-y-3">
          <p className="text-[14px] text-[#64748b]">Kolam tidak ditemukan.</p>
          <Link href="/desktop/farms" className="text-[13px] font-bold text-[#00629b] hover:underline">
            ← Kembali ke Daftar Kolam
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title={`${pond.name} · ${pond.species}`}
        subtitle={`${farm.name || 'Tambak Mitra'} · Siklus Hari ke-${pond.cycleDay} (${pond.cycleStage})`}
        breadcrumb={`Operasional / Kolam / ${pond.name}`}
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        <div className="flex items-center justify-between">
          <Link href="/desktop/farms" className="text-[12px] font-semibold text-[#00629b] inline-flex items-center gap-1 hover:underline">
            <ChevronLeft className="size-4" /> Kembali ke Daftar Kolam
          </Link>
          {(pond.status === 'Kritis' || pond.status === 'Perhatian') && (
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
              className="h-9 px-4 rounded-xl bg-[#00629b] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="size-4" />
              <span>Tandai Ditangani</span>
            </button>
          )}
        </div>

        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[11px] text-[#64748b]">pH Air</p>
            <p className="text-[22px] font-extrabold">{formatReading(pond.telemetry.ph, 1)}</p>
          </div>
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[11px] text-[#64748b]">Suhu Air</p>
            <p className="text-[22px] font-extrabold">{formatReading(pond.telemetry.temperatureC, 1)}°C</p>
          </div>
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[11px] text-[#64748b]">Oksigen (DO)</p>
            <p className="text-[16px] font-bold text-[#64748b] mt-1">
              {pond.telemetry.dissolvedOxygenMgL != null
                ? `${formatReading(pond.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                : 'Belum tersedia'}
            </p>
          </div>
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[11px] text-[#64748b]">Amonia (NH₃)</p>
            <p className="text-[16px] font-bold text-[#64748b] mt-1">
              {pond.telemetry.ammoniaMgL != null ? `${pond.telemetry.ammoniaMgL} mg/L` : 'Belum tersedia'}
            </p>
          </div>
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[11px] text-[#64748b]">Kekeruhan</p>
            <p className="text-[22px] font-extrabold">{formatReading(pond.telemetry.turbidityNtu, 1)} NTU</p>
          </div>
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[11px] text-[#64748b]">TDS</p>
            <p className="text-[22px] font-extrabold">
              {pond.telemetry.tdsPpm != null ? `${Math.round(pond.telemetry.tdsPpm)} ppm` : '—'}
            </p>
          </div>
        </section>

        <WaterAiDiagnosticsCard
          loading={aiLoading}
          error={aiError}
          aiEngine={aiEngine}
          anomaly={aiAnomaly}
          risk={aiRisk}
          recommendations={recommendations}
          onRefresh={() => fetchDiagnostics()}
          variant="desktop"
          isSeededDemo={isSeededDemoAccount(currentUser)}
          liveReadings={pond.sensor?.readings ?? []}
          pondId={pond.id}
          pondName={pond.name}
        />
      </div>
    </div>
  );
}
