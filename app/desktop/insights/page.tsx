'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

export default function DesktopInsightsPage() {
  const { ponds, resolvePondAlert } = useMitraStore();
  const alerts = ponds.filter((p) => p.status === 'Kritis' || p.status === 'Perhatian');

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
          alerts.map((pond) => (
            <div
              key={pond.id}
              className="bg-white border border-[#e7eff4] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-[#00629b]" />
                  <h2 className="text-[15px] font-bold">
                    {pond.name} ({pond.species}) · {pond.status}
                  </h2>
                </div>
                <p className="text-[12px] text-[#64748b]">
                  pH {formatReading(pond.telemetry.ph, 1)} · Suhu {formatReading(pond.telemetry.temperatureC, 1)}°C · Kekeruhan {formatReading(pond.telemetry.turbidityNtu, 1)} NTU · DO:{' '}
                  {pond.telemetry.dissolvedOxygenMgL != null
                    ? `${formatReading(pond.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                    : 'Belum tersedia'}
                </p>
                <p className="text-[12px] text-[#173251]">
                  {pond.activeInsight?.summary || pond.sensor?.issues?.join(' · ') || 'Periksa kualitas air dan sirkulasi kincir.'}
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
          ))
        )}
      </div>
    </div>
  );
}
