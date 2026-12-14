'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

type InsightFilter = 'semua' | 'kritis' | 'perhatian';
type HorizonKey = '30' | '60' | '120';

export default function MitraInsightsPage() {
  const { ponds, resolvePondAlert } = useMitraStore();
  const [filter, setFilter] = useState<InsightFilter>('semua');
  const [horizon, setHorizon] = useState<HorizonKey>('30');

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

                <h2 className="text-[14px] font-semibold text-[#0f172a]">
                  {pond.name} • {pond.status}
                </h2>

                <p className="text-[13px] text-[#64748b] leading-[18px]">
                  {pond.activeInsight?.summary ||
                    (pond.sensor?.issues?.length
                      ? pond.sensor.issues.join(' · ')
                      : 'Parameter air memerlukan penyesuaian pakan & sirkulasi.')}
                </p>

                {/* Horizon Selector */}
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { key: '30', label: '+30 Menit' },
                      { key: '60', label: '+60 Menit' },
                      { key: '120', label: '+120 Menit' },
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

                {/* Telemetry Summary Box */}
                <div className="bg-[#fee2e2]/60 rounded-xl px-3 py-2 flex flex-col gap-0.5">
                  <p className="text-[11px] font-semibold text-[#0f172a]">
                    Pembacaan Saat Ini (Horizon Analisis +{horizon}m)
                  </p>
                  <p className="text-[11px] font-medium text-[#0f172a] leading-[16px]">
                    pH {formatReading(pond.telemetry.ph, 1)} • Suhu {formatReading(pond.telemetry.temperatureC, 1)}°C • Kekeruhan {formatReading(pond.telemetry.turbidityNtu, 1)} NTU • DO:{' '}
                    {pond.telemetry.dissolvedOxygenMgL != null
                      ? `${formatReading(pond.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                      : 'Belum tersedia'}
                  </p>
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
