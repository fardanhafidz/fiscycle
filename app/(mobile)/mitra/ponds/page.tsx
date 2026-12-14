'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Plus,
  Minus,
  ChevronRight,
  ChevronLeft,
  Radio,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

type StatusFilter = 'Semua' | 'Baik' | 'Perhatian' | 'Kritis' | 'Offline';

export default function MitraPondsPage() {
  const { ponds, devices, getPondSummaryCounts, logFeedForPond } = useMitraStore();
  const summary = getPondSummaryCounts();

  const [viewMode, setViewMode] = useState<'aktif' | 'riwayat'>('aktif');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('Semua');
  const [selectedPondId, setSelectedPondId] = useState<string>(
    ponds[0]?.id || ''
  );
  const [feedStepKg, setFeedStepKg] = useState<number>(12);
  const [savingFeed, setSavingFeed] = useState(false);

  const onlineCount = devices.filter((d) => d.status === 'Online').length;
  const totalBiomassKg = ponds.reduce(
    (acc, p) => acc + (p.harvest?.estimatedBiomassKg || 0),
    0
  );
  const dailyFeedTotal = ponds.reduce(
    (acc, p) => acc + (p.feed?.dailyTargetKg || 0),
    0
  );
  const harvestReadyCount = ponds.filter(
    (p) => p.harvest?.readinessStatus === 'Siap Panen'
  ).length;

  const filteredPonds = useMemo(() => {
    return ponds.filter((p) => {
      if (statusFilter === 'Semua') return true;
      if (statusFilter === 'Offline') return false;
      return p.status === statusFilter;
    });
  }, [ponds, statusFilter]);

  const featuredPond =
    filteredPonds.find((p) => p.id === selectedPondId) ||
    filteredPonds[0] ||
    ponds[0];

  const otherPonds = ponds.filter((p) => p.id !== featuredPond?.id);

  const handleLogFeed = async () => {
    if (!featuredPond || savingFeed) return;
    setSavingFeed(true);
    try {
      await logFeedForPond(featuredPond.id, feedStepKg);
      toast.success(`Pakan ${feedStepKg} kg dicatat untuk ${featuredPond.name}!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mencatat pakan.');
    } finally {
      setSavingFeed(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header - Clean Daylight Top Bar (Figma 437:2554) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 pt-3.5 pb-4 flex flex-col gap-1.5 sticky top-0 z-30">
        <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
          Kolam &amp; Ikan
        </h1>
        <Link
          href="/mitra/devices"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748b] hover:text-[#0c6b98] w-fit"
        >
          <span className="size-1.5 rounded-full bg-[#0d9488]" />
          <span>
            {onlineCount}/{devices.length} Sensor Aktif
          </span>
          <Radio className="size-3.5 text-[#0c6b98]" />
        </Link>
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* View Mode Tabs (Figma 437:2563) */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setViewMode('aktif')}
            className={`h-10 rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'aktif'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Kolam Aktif
          </button>
          <button
            type="button"
            onClick={() => setViewMode('riwayat')}
            className={`h-10 rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              viewMode === 'riwayat'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Riwayat
          </button>
        </div>

        {/* Add Pond CTA (Figma 437:2570) */}
        <Link
          href="/mitra/ponds/new"
          className="h-11 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <Plus className="size-5" />
          <span>Tambah Kolam Baru</span>
        </Link>

        {/* 4-Pill Summary (Figma 437:2575) */}
        <div className="grid grid-cols-4 gap-1.5">
          <div className="bg-white border border-[#e2e8f0] rounded-xl py-2 px-1.5 text-center">
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {summary.total}
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">Aktif</p>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-xl py-2 px-1.5 text-center">
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {(totalBiomassKg / 1000).toFixed(1).replace('.', ',')} t
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">Biomassa</p>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-xl py-2 px-1.5 text-center">
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {Math.round(dailyFeedTotal)} kg
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">Pakan/hr</p>
          </div>
          <div className="bg-[#e6f7f4] rounded-xl py-2 px-1.5 text-center">
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {harvestReadyCount}
            </p>
            <p className="text-[11px] font-medium text-[#0f172a]">Siap Panen</p>
          </div>
        </div>

        {/* Status Filter Pills (Figma 437:2596) */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { key: 'Semua', label: `Semua (${summary.total})` },
              { key: 'Baik', label: `Baik (${summary.baik})` },
              { key: 'Perhatian', label: `Perhatian (${summary.perhatian})` },
              { key: 'Kritis', label: `Kritis (${summary.kritis})` },
            ] as const
          ).map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setStatusFilter(f.key)}
              className={`h-8 px-3 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === f.key
                  ? 'bg-[#0f172a] text-white'
                  : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {viewMode === 'aktif' ? (
          <>
            {/* Featured Pond Card (Figma 437:2610+) */}
            {featuredPond && (
              <section className="bg-white border border-[#e2e8f0] rounded-2xl p-3 flex flex-col gap-3">
                <div className="aspect-video relative rounded-xl overflow-hidden bg-[#ebf5fa]">
                  <Image
                    src={featuredPond.imageUrl || '/images/pond-1.jpg'}
                    alt={featuredPond.name}
                    fill
                    className="object-cover"
                    sizes="360px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        featuredPond.status === 'Baik'
                          ? 'bg-[#e6f7f4] text-[#0f172a]'
                          : featuredPond.status === 'Perhatian'
                          ? 'bg-[#fef3c7] text-[#0f172a]'
                          : 'bg-[#fee2e2] text-[#dc2626]'
                      }`}
                    >
                      {featuredPond.status}
                    </span>

                    <Link
                      href={`/mitra/ponds/${featuredPond.id}`}
                      className="px-2.5 py-0.5 rounded-full bg-white/90 text-[#0c6b98] text-[11px] font-semibold hover:bg-white transition-colors"
                    >
                      Detail Lengkap ›
                    </Link>
                  </div>

                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <p className="text-[16px] font-bold leading-tight">
                      {featuredPond.name} • {featuredPond.species}
                    </p>
                    <p className="text-[11px] text-white/90">
                      Hari ke-{featuredPond.cycleDay} ({featuredPond.cycleStage}) •{' '}
                      {featuredPond.harvest.estimatedBiomassKg} kg biomassa
                    </p>
                  </div>
                </div>

                {/* 4 Water Metrics */}
                <div className="grid grid-cols-4 gap-1.5">
                  <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-2 text-center">
                    <p className="text-[10px] text-[#64748b] font-medium">pH</p>
                    <p className="text-[14px] font-bold text-[#0f172a]">
                      {formatReading(featuredPond.telemetry.ph, 1)}
                    </p>
                  </div>
                  <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-2 text-center">
                    <p className="text-[10px] text-[#64748b] font-medium">Suhu</p>
                    <p className="text-[14px] font-bold text-[#0f172a]">
                      {formatReading(featuredPond.telemetry.temperatureC, 1)}°C
                    </p>
                  </div>
                  <div
                    className={`rounded-xl p-2 text-center border ${
                      featuredPond.telemetry.dissolvedOxygenMgL == null
                        ? 'bg-[#f8fafc] border-[#e2e8f0]'
                        : featuredPond.telemetry.dissolvedOxygenMgL < 4
                        ? 'bg-[#fee2e2] border-[#dc2626]/40'
                        : 'bg-[#e6f7f4] border-[#0d9488]/30'
                    }`}
                  >
                    <p className="text-[10px] text-[#64748b] font-medium">DO</p>
                    <p
                      className={`font-bold text-[#0f172a] ${
                        featuredPond.telemetry.dissolvedOxygenMgL == null
                          ? 'text-[10px] leading-[18px] text-[#64748b]'
                          : 'text-[14px]'
                      }`}
                    >
                      {featuredPond.telemetry.dissolvedOxygenMgL != null
                        ? formatReading(featuredPond.telemetry.dissolvedOxygenMgL, 1)
                        : 'Belum tersedia'}
                    </p>
                  </div>
                  <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-2 text-center">
                    <p className="text-[10px] text-[#64748b] font-medium">NTU</p>
                    <p className="text-[14px] font-bold text-[#0f172a]">
                      {formatReading(featuredPond.telemetry.turbidityNtu, 1)}
                    </p>
                  </div>
                </div>

                {/* Feeding Stepper & Log (Figma 437:2876) */}
                <div className="border-t border-[#e2e8f0] pt-3 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#0f172a]">
                      Catat Pakan Hari Ini
                    </span>
                    <span className="text-[#64748b] font-medium">
                      Realisasi: {featuredPond.feed.realizedTodayKg} /{' '}
                      {featuredPond.feed.dailyTargetKg} kg
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-11 bg-[#f1f5f9] rounded-full px-1.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setFeedStepKg((v) => Math.max(1, v - 1))}
                        className="size-8 rounded-full bg-white flex items-center justify-center text-[#0f172a] hover:bg-slate-50 cursor-pointer"
                        aria-label="Kurangi berat pakan"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span className="text-[14px] font-bold text-[#0f172a]">
                        {feedStepKg} kg
                      </span>
                      <button
                        type="button"
                        onClick={() => setFeedStepKg((v) => v + 1)}
                        className="size-8 rounded-full bg-[#0d9488] flex items-center justify-center text-white hover:bg-[#0b7e73] cursor-pointer"
                        aria-label="Tambah berat pakan"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleLogFeed}
                      className="h-11 px-4 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold cursor-pointer shrink-0 transition-colors"
                    >
                      Catat Pakan
                    </button>
                  </div>
                </div>
              </section>
            )}

            {/* Section - Kolam Lainnya (Figma 437:2894) */}
            <section className="flex flex-col gap-2.5">
              <h2 className="text-[16px] font-semibold text-[#0f172a]">
                Kolam Lainnya
              </h2>

              <div className="bg-white border border-[#e2e8f0] rounded-2xl divide-y divide-[#e2e8f0] overflow-hidden">
                {(otherPonds.length > 0 ? otherPonds : filteredPonds).map((pond) => {
                  const pillCls =
                    pond.status === 'Baik'
                      ? 'bg-[#e6f7f4] text-[#0f172a]'
                      : pond.status === 'Perhatian'
                      ? 'bg-[#fef3c7] text-[#0f172a]'
                      : 'bg-[#fee2e2] text-[#dc2626]';

                  return (
                    <div
                      key={pond.id}
                      className="p-3 flex items-center gap-3 hover:bg-[#f8fafc] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPondId(pond.id)}
                        className="relative size-11 rounded-xl overflow-hidden shrink-0 border border-[#e2e8f0] cursor-pointer"
                      >
                        <Image
                          src={pond.imageUrl || '/images/pond-1.jpg'}
                          alt={pond.name}
                          fill
                          className="object-cover"
                          sizes="44px"
                        />
                      </button>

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
                            className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${pillCls}`}
                          >
                            {pond.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748b] font-medium mt-0.5">
                          H-{pond.cycleDay} •{' '}
                          {pond.telemetry.dissolvedOxygenMgL != null
                            ? `DO ${formatReading(pond.telemetry.dissolvedOxygenMgL, 1)}`
                            : 'DO Belum tersedia'}{' '}
                          • pH {formatReading(pond.telemetry.ph, 1)}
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
          </>
        ) : (
          /* Riwayat Tab */
          <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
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
