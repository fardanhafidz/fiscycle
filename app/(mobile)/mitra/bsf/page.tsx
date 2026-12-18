'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Leaf,
  PlusCircle,
  Thermometer,
  Camera,
  Sparkles,
  CheckCircle2,
  Droplet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatReading, formatWeightKg } from '@/lib/format';

type BsfTab = 'ringkasan' | 'input' | 'batch' | 'pemanfaatan';

interface B1AiForecast {
  estimatedYieldKg?: number;
  estimatedHarvestDays?: number;
  feedSavingsPct?: number;
  advice?: string;
}

export default function MitraBsfPage() {
  const ponds = useMitraStore((s) => s.ponds);
  const bsfBatches = useMitraStore((s) => s.bsfBatches);
  const bsfFeedAllocations = useMitraStore((s) => s.bsfFeedAllocations);
  const allocateBsfToPond = useMitraStore((s) => s.allocateBsfToPond);
  const contributions = useWastePointStore((s) => s.contributions);

  const [activeTab, setActiveTab] = useState<BsfTab>('ringkasan');
  const [selectedBatchId, setSelectedBatchId] = useState<string>(
    bsfBatches[0]?.id ?? 'BSF-04'
  );
  const [selectedPondId, setSelectedPondId] = useState<string>(
    ponds[3]?.id ?? ponds[0]?.id ?? 'POND-04'
  );
  const [allocKg, setAllocKg] = useState<number>(25);
  const [aiForecast, setAiForecast] = useState<B1AiForecast | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const availableMaggotKg = useMemo(() => {
    const sum = bsfBatches.reduce((acc, b) => acc + b.estimatedMaggotYieldKg, 0);
    return sum > 0 ? sum : 180;
  }, [bsfBatches]);

  const totalWasteKg = useMemo(() => {
    const sum = bsfBatches.reduce((acc, b) => acc + b.organicInputTotalKg, 0);
    return sum > 0 ? sum : 320;
  }, [bsfBatches]);

  const warningBatch = useMemo(
    () =>
      bsfBatches.find((b) => b.mediaTempC >= 32 || b.mediaHumidityPct < 60) ??
      bsfBatches[0] ??
      null,
    [bsfBatches]
  );

  const handleRunBsfAi = async () => {
    const batch =
      bsfBatches.find((b) => b.id === selectedBatchId) ?? bsfBatches[0];
    if (!batch) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/bridge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          domain: 'bsf_b1',
          payload: {
            batchId: batch.id,
            organicInputKg: batch.organicInputTotalKg,
            dayAge: batch.dayOfCycle,
            temperatureC: batch.mediaTempC,
            humidityPct: batch.mediaHumidityPct,
          },
        }),
      });
      const json = await res.json();
      if (json?.ok && json.data) {
        setAiForecast(json.data);
        toast.success('Prediksi biokonversi AI diperbarui');
      } else {
        toast.info('Menggunakan estimasi lokal BSF');
      }
    } catch {
      toast.error('Gagal menghubungi layanan AI BSF');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAllocateFeed = async () => {
    if (allocKg <= 0) return;
    try {
      await allocateBsfToPond(selectedBatchId, selectedPondId, allocKg);
      toast.success(`${allocKg} kg maggot dialokasikan ke kolam`, {
        description: `Batch #${selectedBatchId} tersinkronisasi ke stok pakan.`,
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal mengalokasikan pakan BSF'
      );
    }
  };

  const tabs: { key: BsfTab; label: string }[] = [
    { key: 'ringkasan', label: 'Ringkasan' },
    { key: 'input', label: 'Input Organik' },
    { key: 'batch', label: 'Batch BSF' },
    { key: 'pemanfaatan', label: 'Pemanfaatan' },
  ];

  const historyRows = useMemo(() => {
    const contribRows = contributions.slice(0, 3).map((c) => ({
      id: c.id,
      title: c.contributorName,
      subtitle: `${c.pickupDate} • ${c.actualKg ?? c.estimatedKg} kg`,
      deltaLabel: `+${Math.max(4, Math.round((c.actualKg ?? c.estimatedKg) * 0.28))} kg BSF`,
      isPositive: true,
    }));

    const allocRows = bsfFeedAllocations.slice(0, 2).map((a) => ({
      id: a.id,
      title: `Alokasi ${a.pondName}`,
      subtitle: `${a.allocatedAt.slice(0, 10)} • #${a.batchId}`,
      deltaLabel: `-${a.maggotKg} kg stok`,
      isPositive: false,
    }));

    return [...contribRows, ...allocRows];
  }, [contributions, bsfFeedAllocations]);

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 pt-[14px] pb-[15px] sticky top-0 z-20">
        <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
          Sirkular
        </h1>
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        {/* Section - Biomassa BSF Tersedia */}
        <section className="bg-[#e6f7f4] rounded-[16px] p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a] tabular-nums">
                {formatWeightKg(availableMaggotKg)}
              </p>
              <p className="text-[11px] font-medium leading-[16px] text-[#0f172a] mt-0.5 max-w-[210px]">
                Biomassa BSF Tersedia • Panen 2 hari lagi
              </p>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-full px-[12px] py-[4px] shrink-0">
              <p className="text-[11px] font-medium leading-[15px] text-[#0f172a] tabular-nums">
                {totalWasteKg} kg
              </p>
              <p className="text-[11px] font-medium leading-[15px] text-[#64748b]">
                limbah
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[13px] leading-[18px] text-[#0f172a]">
            <Leaf className="size-4 text-[#0d9488] shrink-0" />
            <span>Hemat 30% biaya pelet minggu ini</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/mitra/bsf/waste"
              className="bg-[#0c6b98] hover:bg-[#09557a] h-[40px] rounded-full text-white text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
            >
              <PlusCircle className="size-4" />
              <span>Setor Sampah</span>
            </Link>
            <Link
              href="/mitra/bsf/new"
              className="bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] h-[40px] rounded-full text-[#0f172a] text-[11px] font-medium flex items-center justify-center gap-1 transition-colors"
            >
              <PlusCircle className="size-4 text-[#0c6b98]" />
              <span>Buat Batch Baru</span>
            </Link>
          </div>
        </section>

        {/* Tablist - Kategori sirkular */}
        <div
          className="flex gap-2 items-center overflow-x-auto pb-0.5 no-scrollbar"
          role="tablist"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.key)}
                className={`h-[32px] px-3 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0f172a] text-white'
                    : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'ringkasan' && (
          <>
            {/* Urgent Biopond Alert */}
            {warningBatch && (
              <div className="bg-[#fef3c7] border border-[#d97706] rounded-[16px] p-[13px] flex items-center justify-between gap-2">
                <div className="flex items-center gap-[10px] min-w-0">
                  <Thermometer className="size-[18px] text-[#d97706] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                      Biopond #{warningBatch.id} • Suhu{' '}
                      {formatReading(warningBatch.mediaTempC, 1)}°C
                    </p>
                    <p className="text-[11px] font-medium leading-[16px] text-[#0f172a] truncate">
                      Aduk media &amp; cek kelembapan
                    </p>
                  </div>
                </div>
                <Link
                  href={`/mitra/bsf/camera?batchId=${warningBatch.id}`}
                  className="text-[11px] font-medium text-[#0f172a] underline shrink-0"
                >
                  Cek
                </Link>
              </div>
            )}

            {/* Section - Batch BSF Aktif */}
            <section className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
                  Batch BSF Aktif
                </h2>
                <span className="text-[11px] font-medium text-[#64748b]">
                  {bsfBatches.length} biopond • Normal
                </span>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
                {bsfBatches.slice(0, 3).map((batch) => {
                  const daysLeft = Math.max(1, 14 - batch.dayOfCycle);
                  return (
                    <div
                      key={batch.id}
                      className="p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                          Batch #{batch.id} • H-{batch.dayOfCycle}
                        </p>
                        <p className="text-[11px] font-medium leading-[16px] text-[#64748b] truncate">
                          {batch.mediaHumidityPct}% • {formatReading(batch.mediaTempC, 0)}°C •
                          Panen {daysLeft} hari
                        </p>
                      </div>

                      <Link
                        href={`/mitra/bsf/camera?batchId=${batch.id}`}
                        className="bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] h-[36px] px-[13px] rounded-full flex items-center gap-1 text-[11px] font-medium text-[#0f172a] shrink-0 transition-colors"
                      >
                        <Camera className="size-4 text-[#0c6b98]" />
                        <span>Sampling</span>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Section - Riwayat Setoran */}
            <section className="flex flex-col gap-3">
              <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
                Riwayat Setoran
              </h2>

              <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
                {historyRows.map((row) => (
                  <div
                    key={row.id}
                    className="p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                        {row.title}
                      </p>
                      <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                        {row.subtitle}
                      </p>
                    </div>
                    <span
                      className={`text-[14px] font-semibold leading-[20px] tabular-nums shrink-0 ${
                        row.isPositive ? 'text-[#0c6b98]' : 'text-[#0f172a]'
                      }`}
                    >
                      {row.deltaLabel}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}

        {activeTab === 'input' && (
          <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#0f172a]">
                Input Limbah Organik Masuk
              </h2>
              <Link
                href="/mitra/bsf/waste"
                className="text-[12px] font-semibold text-[#0c6b98]"
              >
                + Catat Baru
              </Link>
            </div>
            <div className="divide-y divide-[#e2e8f0]">
              {contributions.map((c) => (
                <div key={c.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="text-[13px] font-semibold text-[#0f172a]">
                      {c.contributorName}
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      {c.categoryLabel} • {c.pickupDate}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[13px] font-bold text-[#0c6b98] tabular-nums">
                      {c.actualKg ?? c.estimatedKg} kg
                    </p>
                    <p className="text-[10px] font-medium text-[#64748b]">{c.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'batch' && (
          <section className="flex flex-col gap-3">
            <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-4 text-[#0c6b98]" />
                  <h2 className="text-[14px] font-semibold text-[#0f172a]">
                    Prediksi Biokonversi AI (B1)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleRunBsfAi}
                  disabled={aiLoading}
                  className="h-[30px] px-3 rounded-full bg-[#e6f7f4] text-[#0d9488] text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                >
                  {aiLoading ? 'Menganalisis...' : 'Hitung Prediksi'}
                </button>
              </div>
              {aiForecast ? (
                <div className="bg-[#ebf5fa] rounded-[12px] p-3 text-[12px] text-[#0f172a] flex flex-col gap-1">
                  <p className="font-semibold">
                    Est. Panen Maggot: {aiForecast.estimatedYieldKg ?? 48} kg (
                    {aiForecast.estimatedHarvestDays ?? 2} hari)
                  </p>
                  <p className="text-[#64748b]">
                    {aiForecast.advice ??
                      'Kelembapan ideal untuk konversi larva fase akhir.'}
                  </p>
                </div>
              ) : (
                <p className="text-[12px] text-[#64748b]">
                  Pilih batch di bawah atau klik Hitung Prediksi untuk estimasi panen AI.
                </p>
              )}
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
              {bsfBatches.map((b) => (
                <div key={b.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-[#0f172a]">
                      #{b.id} • {b.name} (Hari ke-{b.dayOfCycle})
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      Input {b.organicInputTotalKg} kg • Target panen{' '}
                      {b.estimatedMaggotYieldKg} kg
                    </p>
                  </div>
                  <Link
                    href={`/mitra/bsf/camera?batchId=${b.id}`}
                    className="h-[32px] px-3 rounded-full bg-[#0c6b98] text-white text-[11px] font-semibold flex items-center gap-1"
                  >
                    <Camera className="size-3.5" /> Sampling
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'pemanfaatan' && (
          <section className="flex flex-col gap-3">
            <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Droplet className="size-4 text-[#0d9488]" />
                <h2 className="text-[15px] font-semibold text-[#0f172a]">
                  Alokasi Maggot ke Kolam
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-[#64748b] block mb-1">
                    Batch Sumber
                  </label>
                  <select
                    value={selectedBatchId}
                    onChange={(e) => setSelectedBatchId(e.target.value)}
                    className="w-full h-[38px] rounded-[10px] border border-[#e2e8f0] px-2.5 text-[13px] bg-white text-[#0f172a]"
                  >
                    {bsfBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        #{b.id} ({b.estimatedMaggotYieldKg} kg)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-medium text-[#64748b] block mb-1">
                    Kolam Tujuan
                  </label>
                  <select
                    value={selectedPondId}
                    onChange={(e) => setSelectedPondId(e.target.value)}
                    className="w-full h-[38px] rounded-[10px] border border-[#e2e8f0] px-2.5 text-[13px] bg-white text-[#0f172a]"
                  >
                    {ponds.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.species})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-[#64748b]">Jumlah maggot (kg)</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={allocKg}
                  onChange={(e) => setAllocKg(Number(e.target.value) || 0)}
                  className="w-24 h-[36px] rounded-[10px] border border-[#e2e8f0] px-2.5 text-right text-[13px] font-semibold text-[#0f172a]"
                />
              </div>

              <button
                type="button"
                onClick={handleAllocateFeed}
                className="w-full h-[40px] rounded-full bg-[#0c6b98] text-white text-[13px] font-semibold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="size-4" />
                <span>Alokasikan Pakan BSF</span>
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
