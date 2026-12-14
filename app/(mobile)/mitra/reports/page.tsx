'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Download, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatNumberId } from '@/lib/format';

type PeriodKey = 'mingguan' | 'bulanan' | 'kustom';
type CatKey = 'ringkasan' | 'kolam' | 'bsf';

export default function MitraReportsPage() {
  const { ponds, bsfBatches } = useMitraStore();
  const [period, setPeriod] = useState<PeriodKey>('mingguan');
  const [category, setCategory] = useState<CatKey>('ringkasan');

  const totalBiomassKg = ponds.reduce(
    (acc, p) => acc + (p.harvest?.estimatedBiomassKg || 0),
    0
  );
  const totalBsfKg = bsfBatches.reduce(
    (acc, b) => acc + b.estimatedMaggotYieldKg,
    0
  );

  const handleExport = (format: 'PDF' | 'XLS') => {
    if (format === 'PDF') {
      if (typeof window !== 'undefined') window.print();
      return;
    }

    const header = ['Kolam', 'Komoditas', 'Status', 'pH', 'Suhu C', 'Kekeruhan NTU', 'DO mg/L', 'Est Panen kg'];
    const rows = ponds.map((p) => [
      p.name,
      p.species,
      p.status,
      p.telemetry.ph ?? '',
      p.telemetry.temperatureC ?? '',
      p.telemetry.turbidityNtu ?? '',
      p.telemetry.dissolvedOxygenMgL ?? 'Belum tersedia',
      p.harvest.estimatedBiomassKg,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fiscycle-laporan-${period}-${category}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Laporan CSV berhasil diunduh!');
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header (Figma 437:2161) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 py-3.5 grid grid-cols-12 items-center sticky top-0 z-30">
        <div className="col-span-2">
          <Link
            href="/mitra/dashboard"
            aria-label="Kembali ke Beranda"
            className="size-9 rounded-full bg-[#f1f5f9] border border-[#cbd5e1] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold text-[#0f172a]">
          Laporan
        </h1>
        <div className="col-span-2" />
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* Section - Filter Periode & Kategori (Figma 437:2169) */}
        <section className="flex flex-col gap-2.5">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: 'mingguan', label: 'Mingguan' },
                { key: 'bulanan', label: 'Bulanan' },
                { key: 'kustom', label: 'Kustom' },
              ] as const
            ).map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => setPeriod(p.key)}
                className={`h-9 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                  period === p.key
                    ? 'bg-[#0c6b98] text-white'
                    : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { key: 'ringkasan', label: 'Ringkasan' },
                { key: 'kolam', label: 'Kolam' },
                { key: 'bsf', label: 'BSF & Jual' },
              ] as const
            ).map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`h-8 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                  category === c.key
                    ? 'bg-[#0f172a] text-white'
                    : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </section>

        {/* Section - Metrik Performa (Figma 437:2184) */}
        <section className="grid grid-cols-2 gap-2.5">
          <div className="bg-[#e6f7f4] rounded-2xl p-3">
            <p className="text-[11px] font-medium text-[#0f172a]">Total Panen</p>
            <p className="text-[20px] font-bold text-[#0f172a] leading-[28px]">
              1,42 ton
            </p>
            <p className="text-[11px] font-medium text-[#0c6b98]">
              +12% vs lalu
            </p>
          </div>

          <div className="bg-[#ebf5fa] rounded-2xl p-3">
            <p className="text-[11px] font-medium text-[#0f172a]">
              Pakan &amp; FCR
            </p>
            <p className="text-[20px] font-bold text-[#0f172a] leading-[28px]">
              1,24 FCR
            </p>
            <p className="text-[11px] font-medium text-[#0d9488]">
              Hemat 30% BSF
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-3">
            <p className="text-[11px] font-medium text-[#64748b]">
              Biomassa Hidup
            </p>
            <p className="text-[20px] font-bold text-[#0f172a] leading-[28px]">
              {formatNumberId(totalBiomassKg)} kg
            </p>
            <p className="text-[11px] font-medium text-[#0d9488]">
              {ponds.length} kolam aktif
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-3">
            <p className="text-[11px] font-medium text-[#64748b]">
              Maggot BSF
            </p>
            <p className="text-[20px] font-bold text-[#0f172a] leading-[28px]">
              {formatNumberId(totalBsfKg)} kg
            </p>
            <p className="text-[11px] font-medium text-[#0c6b98]">
              Nilai Rp 41,2 jt
            </p>
          </div>
        </section>

        {/* Simple Clean Weekly Bar Overview */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Efisiensi Pakan Sirkular
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0d9488]">
              <CheckCircle2 className="size-3.5" /> Terverifikasi
            </span>
          </div>

          <div className="space-y-2.5">
            {ponds.slice(0, 4).map((p) => (
              <div key={p.id} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#0f172a]">
                    {p.name} ({p.species})
                  </span>
                  <span className="font-semibold text-[#0c6b98]">
                    {p.feed.bsfMaggotSharePct}% BSF
                  </span>
                </div>
                <div className="h-2 w-full bg-[#f1f5f9] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0d9488] rounded-full"
                    style={{ width: `${Math.min(100, p.feed.bsfMaggotSharePct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Export Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => handleExport('PDF')}
            className="h-11 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="size-4" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('XLS')}
            className="h-11 rounded-full bg-white border border-[#e2e8f0] hover:bg-slate-50 text-[#0f172a] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="size-4" />
            <span>Ekspor XLS</span>
          </button>
        </div>
      </div>
    </div>
  );
}
