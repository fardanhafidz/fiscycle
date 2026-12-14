'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Leaf,
  Plus,
  Camera,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Cpu,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatWeightKg } from '@/lib/format';

type CircularTab = 'ringkasan' | 'input' | 'batch' | 'pemanfaatan';

export default function MitraBsfPage() {
  const { bsfBatches, bsfFeedAllocations } = useMitraStore();
  const { contributions } = useWastePointStore();

  const [activeTab, setActiveTab] = useState<CircularTab>('ringkasan');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState<'LIVE_FASTAPI' | 'DETERMINISTIC_FALLBACK' | null>(
    null
  );
  const [b1Result, setB1Result] = useState({
    predictedNextWeightMg: 0,
    expectedDeltaMg: 0,
    horizonDays: 3,
  });
  const [dssAdvice, setDssAdvice] = useState<string[]>([]);

  const activeBatch = bsfBatches.find((b) => b.status === 'Perhatian') || bsfBatches[0];

  const fetchAiForecast = async () => {
    if (!activeBatch) return;
    setAiLoading(true);
    try {
      const currentWeightMg = 170.0;
      const [b1Res, dssRes] = await Promise.all([
        fetch('/api/ai/bridge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            domain: 'bsf_b1',
            payload: {
              batch_id: activeBatch.id,
              moisture_percent: activeBatch.mediaHumidityPct,
              elapsed_days: activeBatch.dayOfCycle,
              current_weight_mg: currentWeightMg,
              previous_weight_mg: 145.0,
              recent_growth_mg_per_day: 8.3,
              forecast_horizon_days: 3,
            },
          }),
        }),
        fetch('/api/ai/bridge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            domain: 'bsf_dss',
            payload: {
              batch_id: activeBatch.id,
              moisture_percent: activeBatch.mediaHumidityPct,
              substrate_temperature_c: activeBatch.mediaTempC,
              day_of_cycle: activeBatch.dayOfCycle,
            },
          }),
        }),
      ]);

      if (b1Res.ok) {
        const data = await b1Res.json();
        setAiMode(data.mode);
        const predicted =
          data.result?.predicted_weight_mg ??
          data.data?.predicted_next_weight_mg ??
          currentWeightMg;
        setB1Result({
          predictedNextWeightMg: Number(predicted),
          expectedDeltaMg: Number((predicted - currentWeightMg).toFixed(1)),
          horizonDays: 3,
        });
      }

      if (dssRes.ok) {
        const dssData = await dssRes.json();
        const recs = dssData.result?.recommendations ?? dssData.recommendations ?? [];
        if (Array.isArray(recs)) {
          setDssAdvice(recs.map(String));
        }
      }
    } catch {
      // safe deterministic fallback
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    fetchAiForecast();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeBatch?.id]);

  const totalWasteKg = contributions
    .filter((c) => c.status === 'Diterima')
    .reduce((acc, c) => acc + (c.actualKg || c.estimatedKg), 0);

  const totalEstimatedMaggot = bsfBatches.reduce(
    (acc, b) => acc + b.estimatedMaggotYieldKg,
    0
  );
  const totalHarvested = bsfBatches.reduce(
    (acc, b) => acc + b.harvestedMaggotKg,
    0
  );
  const totalAllocated = bsfBatches.reduce(
    (acc, b) => acc + b.allocatedToFeedKg,
    0
  );
  const availableStock = Math.max(0, totalHarvested - totalAllocated);

  const alertBatch = activeBatch;

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header - Clean Daylight Top Bar (Figma 437:2950) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 py-3.5 sticky top-0 z-30 flex items-center justify-between">
        <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
          Sirkular
        </h1>
        <Link
          href="/mitra/bsf/camera"
          className="h-8 px-3 rounded-full bg-[#ebf5fa] text-[#0c6b98] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#dceef8] transition-colors"
        >
          <Camera className="size-3.5" />
          <span>Kamera AI</span>
        </Link>
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* Section - Biomassa BSF Tersedia (Figma 437:2954) */}
        <section className="bg-[#e6f7f4] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
                {formatWeightKg(totalEstimatedMaggot)}
              </p>
              <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                Biomassa BSF Tersedia • Stok siap pakai {availableStock} kg
              </p>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-full px-3 py-1 text-right shrink-0">
              <p className="text-[11px] font-semibold text-[#0f172a] leading-[15px]">
                {totalWasteKg} kg
              </p>
              <p className="text-[10px] text-[#64748b] leading-[14px]">limbah</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[13px] text-[#0f172a]">
            <Leaf className="size-4 text-[#0d9488] shrink-0" />
            <span>Hemat 30% biaya pelet minggu ini</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Link
              href="/mitra/bsf/waste"
              className="h-10 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="size-4" />
              <span>Setor Sampah</span>
            </Link>
            <Link
              href="/mitra/bsf/new"
              className="h-10 rounded-full bg-white border border-[#e2e8f0] hover:bg-slate-50 text-[#0f172a] text-[12px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <Plus className="size-4" />
              <span>Buat Batch Baru</span>
            </Link>
          </div>
        </section>

        {/* Tablist - Kategori sirkular (Figma 437:2979) */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { key: 'ringkasan', label: 'Ringkasan' },
              { key: 'input', label: 'Input Organik' },
              { key: 'batch', label: 'Batch BSF' },
              { key: 'pemanfaatan', label: 'Pemanfaatan' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`h-8 px-3 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === t.key
                  ? 'bg-[#0f172a] text-white'
                  : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Urgent Biopond Alert (Figma 437:2988) */}
        {alertBatch && (
          <div className="bg-[#fef3c7] border border-[#d97706] rounded-2xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertTriangle className="size-5 text-[#d97706] shrink-0" />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0f172a] truncate">
                  {alertBatch.name} • Suhu {alertBatch.mediaTempC}°C • Kelembapan {alertBatch.mediaHumidityPct}%
                </p>
                <p className="text-[11px] font-medium text-[#0f172a]">
                  {dssAdvice[0] || `Input organik ${alertBatch.organicInputTotalKg} kg • Pantau media biopond`}
                </p>
              </div>
            </div>
            <Link
              href="/mitra/bsf/camera"
              className="text-[11px] font-semibold text-[#0f172a] underline shrink-0"
            >
              Cek
            </Link>
          </div>
        )}

        {/* AI Forecast Strip */}
        {(activeTab === 'ringkasan' || activeTab === 'batch') && (
          <section className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Sparkles className="size-4 text-[#0c6b98]" />
                <span className="text-[13px] font-semibold text-[#0f172a]">
                  Prediksi Pertumbuhan Larva AI
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  fetchAiForecast();
                  toast.info('Memperbarui prediksi pertumbuhan larva...');
                }}
                className="text-[11px] font-medium text-[#0c6b98] inline-flex items-center gap-1 cursor-pointer"
              >
                <RefreshCw className={`size-3 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>{aiMode === 'LIVE_FASTAPI' ? 'Live AI' : 'Refresh'}</span>
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-[#f8fafc] rounded-xl p-2 border border-[#e2e8f0]">
                <p className="text-[10px] text-[#64748b]">Estimasi +{b1Result.horizonDays} hr</p>
                <p className="text-[14px] font-bold text-[#0f172a]">
                  {b1Result.predictedNextWeightMg} mg
                </p>
              </div>
              <div className="bg-[#e6f7f4] rounded-xl p-2">
                <p className="text-[10px] text-[#0f172a]">Delta Bobot</p>
                <p className="text-[14px] font-bold text-[#0d9488]">
                  +{b1Result.expectedDeltaMg} mg
                </p>
              </div>
              <Link
                href="/mitra/bsf/camera"
                className="bg-[#ebf5fa] rounded-xl p-2 flex flex-col items-center justify-center hover:bg-[#dceef8] transition-colors"
              >
                <Cpu className="size-4 text-[#0c6b98]" />
                <p className="text-[10px] font-semibold text-[#0c6b98] mt-0.5">
                  Sampling AI
                </p>
              </Link>
            </div>
          </section>
        )}

        {/* Batch BSF Aktif (Figma 437:2999) */}
        {(activeTab === 'ringkasan' || activeTab === 'batch') && (
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#0f172a]">
                Batch BSF Aktif
              </h2>
              <Link
                href="/mitra/bsf/allocate"
                className="text-[12px] font-semibold text-[#0c6b98] hover:underline"
              >
                Alokasikan Pakan ›
              </Link>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-2xl divide-y divide-[#e2e8f0] overflow-hidden">
              {bsfBatches.map((batch) => {
                const badgeCls =
                  batch.status === 'Siap Panen' || batch.status === 'Normal'
                    ? 'bg-[#e6f7f4] text-[#0d9488]'
                    : 'bg-[#fef3c7] text-[#d97706]';

                return (
                  <div key={batch.id} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-[14px] font-semibold text-[#0f172a]">
                          {batch.name}
                        </p>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${badgeCls}`}
                        >
                          {batch.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748b] mt-0.5">
                        H-{batch.dayOfCycle} • Input {batch.organicInputTotalKg} kg • Est. panen{' '}
                        {batch.estimatedMaggotYieldKg} kg
                      </p>
                      {batch.sourceContributionIds.length > 0 && (
                        <p className="text-[10px] font-mono text-[#0c6b98] mt-0.5">
                          Sumber: {batch.sourceContributionIds.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-[13px] font-bold text-[#0f172a]">
                        {Math.max(0, batch.harvestedMaggotKg - batch.allocatedToFeedKg)} kg
                      </p>
                      <p className="text-[10px] text-[#64748b]">siap tebar</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <Link
              href="/mitra/bsf/allocate"
              className="h-11 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold flex items-center justify-center transition-colors"
            >
              Alokasikan Pakan ke Kolam
            </Link>
          </section>
        )}

        {/* Input Organik Terverifikasi */}
        {(activeTab === 'ringkasan' || activeTab === 'input') && (
          <section className="flex flex-col gap-2.5">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">
              Input Organik Terverifikasi
            </h2>
            <div className="bg-white border border-[#e2e8f0] rounded-2xl divide-y divide-[#e2e8f0] overflow-hidden">
              {contributions.slice(0, 5).map((c) => (
                <div key={c.id} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[#0f172a]">
                      {c.id} • {c.contributorName}
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      {c.actualKg || c.estimatedKg} kg • {c.categoryLabel}
                      {c.bsfBatchId ? ` → ${c.bsfBatchId}` : ''}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                      c.status === 'Diterima'
                        ? 'bg-[#e6f7f4] text-[#0d9488]'
                        : 'bg-[#fef3c7] text-[#d97706]'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Log Pemanfaatan Pakan BSF */}
        {(activeTab === 'ringkasan' || activeTab === 'pemanfaatan') && (
          <section className="flex flex-col gap-2.5 pb-2">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">
              Riwayat Tebar Pakan BSF ke Kolam
            </h2>
            <div className="bg-white border border-[#e2e8f0] rounded-2xl divide-y divide-[#e2e8f0] overflow-hidden">
              {bsfFeedAllocations.map((a) => (
                <div key={a.id} className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 text-[#0d9488]" />
                    <div>
                      <p className="text-[13px] font-semibold text-[#0f172a]">
                        {a.pondName} • {a.maggotKg} kg maggot
                      </p>
                      <p className="text-[11px] text-[#64748b] font-mono">
                        {a.id} • dari {a.batchId}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-[#0d9488]">
                    Teralokasi
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
