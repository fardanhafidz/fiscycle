'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, ChevronLeft, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

export default function DesktopPondDetailPage() {
  const params = useParams<{ pondId: string }>();
  const pondId = params?.pondId || '';
  const { farm, ponds, resolvePondAlert } = useMitraStore();
  const pond = ponds.find((p) => p.id === pondId);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState<string | null>(null);
  const [forecasts, setForecasts] = useState<
    Array<{ horizon_minutes: number; ph: number; temperature_c: number; turbidity_ntu: number }>
  >([]);
  const [recommendations, setRecommendations] = useState<
    Array<{ title: string; action: string; severity: string }>
  >([]);

  const fetchForecast = async () => {
    if (!pond) return;
    setAiLoading(true);
    try {
      const q = new URLSearchParams({
        ph: String(pond.telemetry.ph ?? 7.2),
        temperatureC: String(pond.telemetry.temperatureC ?? 28.5),
        turbidityNtu: String(pond.telemetry.turbidityNtu ?? 12),
      });
      if (pond.telemetry.dissolvedOxygenMgL != null) {
        q.set('doMgL', String(pond.telemetry.dissolvedOxygenMgL));
      }
      const res = await fetch(`/api/ai/recommend/${pond.id}?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAiMode(data.mode || null);
        if (Array.isArray(data.forecasts)) setForecasts(data.forecasts);
        if (Array.isArray(data.recommendations)) setRecommendations(data.recommendations);
      }
    } catch {
      // safe fallback
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (pond) fetchForecast();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pond?.id]);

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

        <section className="bg-white border border-[#e7eff4] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-[#00629b]" />
              <h2 className="text-[16px] font-bold">Prediksi Kualitas Air &amp; DSS AI</h2>
            </div>
            <button
              type="button"
              onClick={fetchForecast}
              disabled={aiLoading}
              className="text-[12px] font-semibold text-[#00629b] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`size-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
              <span>{aiMode || 'Muat Ulang'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {forecasts.map((fc) => (
              <div key={fc.horizon_minutes} className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3">
                <p className="text-[12px] font-bold text-[#00629b]">+{fc.horizon_minutes} Menit</p>
                <p className="text-[13px] font-semibold mt-1">
                  pH {fc.ph.toFixed(2)} · {fc.temperature_c.toFixed(1)}°C · {fc.turbidity_ntu.toFixed(1)} NTU
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            {recommendations.map((rec, i) => (
              <div key={i} className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 text-[12px]">
                <span className="font-bold text-[#173251]">{rec.title}: </span>
                <span className="text-[#475569]">{rec.action}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
