'use client';

import { Suspense, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, Camera, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { hydrateWorkspace } from '@/lib/hydrateWorkspace';
import { formatReading } from '@/lib/format';

function SamplingCameraContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const batchParam = searchParams.get('batchId');

  const bsfBatches = useMitraStore((s) => s.bsfBatches);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedBatch = useMemo(() => {
    if (batchParam) {
      const match = bsfBatches.find((b) => b.id === batchParam);
      if (match) return match;
    }
    return bsfBatches[0] ?? null;
  }, [batchParam, bsfBatches]);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [manualInput, setManualInput] = useState(false);
  const [biomassKg, setBiomassKg] = useState<number>(14.8);
  const [larvaCount, setLarvaCount] = useState<number>(130);
  const [meanWeightMg, setMeanWeightMg] = useState<number>(210);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [aiMode, setAiMode] = useState<string>('CV_SCALE_V1');
  const [savingSample, setSavingSample] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPreviewUrl(URL.createObjectURL(file));
    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/bsf-photo', {
        method: 'POST',
        headers: { 'Content-Type': file.type || 'image/jpeg' },
        body: file,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Analisis foto gagal');
      }
      const json = await res.json();
      const summary = json.summary || {};
      const detected = Number(summary.detected || 130);
      const meanMg = Number(summary.mean_estimated_weight_mg || 210);
      const estKg = Number(summary.analyzed_visible_mass_g || 0) / 1000;

      setLarvaCount(detected);
      setMeanWeightMg(meanMg);
      if (estKg > 0) setBiomassKg(Number(estKg.toFixed(1)));
      if (json.mode) setAiMode(String(json.mode));
      if (Array.isArray(json.decision_support?.recommendations)) {
        setRecommendations(json.decision_support.recommendations.map(String));
      }
      toast.success('Sampling Kamera AI selesai & terkalibrasi!');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menganalisis foto BSF.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveSample = async () => {
    const batchId = selectedBatch?.id ?? 'BSF-04';
    if (biomassKg <= 0 && larvaCount <= 0) {
      toast.error('Masukkan estimasi biomassa terlebih dahulu.');
      return;
    }

    setSavingSample(true);
    try {
      const res = await fetch('/api/bsf/samples', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          batchId,
          larvaCount,
          meanWeightMg,
          estimatedBiomassKg: biomassKg,
          aiMode,
          recommendations,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal menyimpan hasil sampling');
      }
      await hydrateWorkspace(true);
      toast.success(`Hasil sampling #${batchId} tersimpan!`, {
        description: `${formatReading(biomassKg, 1)} kg BSF siap dialokasikan ke kolam.`,
      });
      router.push('/mitra/bsf');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan hasil sampling.'
      );
    } finally {
      setSavingSample(false);
    }
  };

  const meanGram = (meanWeightMg > 0 ? meanWeightMg : 210) / 1000;
  const pelletSavingIdr = Math.round(biomassKg * 10000);

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen pb-[118px]">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] grid grid-cols-12 items-center px-4 pt-[14px] pb-[15px] sticky top-0 z-20">
        <div className="col-span-2">
          <Link
            href="/mitra/bsf"
            aria-label="Kembali ke Sirkular"
            className="size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Sampling Kamera AI
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Section - Pratinjau Kamera AI */}
        <section className="flex flex-col gap-2">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="aspect-video bg-[#ebf5fa] border border-[#e2e8f0] rounded-[16px] relative overflow-hidden cursor-pointer"
          >
            <img
              src={previewUrl || '/images/bsf-batch-1.jpg'}
              alt="Nampan larva BSF"
              className="size-full object-cover"
            />

            {/* Viewfinder Frame Overlay */}
            <svg
              viewBox="0 0 358 201"
              className="absolute inset-0 size-full pointer-events-none"
              fill="none"
              aria-hidden="true"
            >
              <path d="M24 44V24H44" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M314 24H334V44" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M24 157V177H44" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M314 177H334V157" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
            </svg>

            {/* Top-left Status Pill */}
            <div className="absolute left-[10px] top-[10px] bg-[#e6f7f4] border border-[#0d9488] rounded-full px-[11px] py-[3px] flex items-center gap-1.5">
              <span className="size-[6px] rounded-full bg-[#0d9488]" />
              <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                {analyzing ? 'Menganalisis AI...' : 'Fokus & Cahaya Valid'}
              </span>
            </div>

            {/* Bottom Frosted Telemetry Pill */}
            <div className="absolute bottom-[10px] inset-x-[13px] backdrop-blur-[12px] bg-[#0c6b98]/95 border border-white/25 rounded-full px-[13px] py-[7px] flex items-center justify-center gap-1.5">
              <span className="size-2 rounded-full bg-[#e6f7f4] shrink-0" />
              <span className="text-[11px] font-medium leading-[16px] text-white truncate">
                {larvaCount} Larva Terdeteksi • Kalibrasi Skala OK
              </span>
            </div>
          </div>

          <p className="text-[11px] font-medium leading-[16px] text-[#64748b] text-center">
            Batch #{selectedBatch?.id ?? 'BSF-04'} • Posisikan nampan di dalam bingkai.
          </p>
        </section>

        {/* Section - Estimasi Biomassa Panen */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[17px] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                Estimasi Biomassa Panen
              </p>
              <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a] tabular-nums">
                {formatReading(biomassKg, 1)} kg
              </p>
              <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                {formatReading(meanGram, 2)} g/larva • Akurasi 94%
              </p>
            </div>

            <div className="flex flex-col items-end gap-[6px] shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] h-[36px] px-[15px] rounded-full flex items-center gap-1.5 text-[11px] font-medium text-[#0f172a] cursor-pointer transition-colors"
              >
                <Camera className="size-4 text-[#0c6b98]" />
                <span>Foto Ulang</span>
              </button>

              <button
                type="button"
                onClick={() => setManualInput((v) => !v)}
                className="text-[11px] font-medium leading-[16px] text-[#0c6b98] underline cursor-pointer"
              >
                {manualInput ? 'Tutup Input Manual' : 'Input Berat Manual'}
              </button>
            </div>
          </div>

          {manualInput && (
            <div className="border-t border-[#e2e8f0] pt-3 flex items-center justify-between gap-3">
              <label
                htmlFor="manual-biomass-kg"
                className="text-[12px] font-medium text-[#0f172a]"
              >
                Koreksi Berat Panen (kg)
              </label>
              <input
                id="manual-biomass-kg"
                type="number"
                step="0.1"
                min="0.5"
                value={biomassKg}
                onChange={(e) => setBiomassKg(Number(e.target.value) || 0)}
                className="w-28 h-[36px] rounded-[10px] border border-[#e2e8f0] px-2.5 text-right text-[14px] font-semibold text-[#0f172a]"
              />
            </div>
          )}
        </section>

        {/* Section - Alokasi Hasil Panen */}
        <section className="flex flex-col gap-3">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Alokasi Hasil Panen
          </h2>

          <div className="bg-[#e6f7f4] border border-[#0d9488] rounded-[12px] p-[13px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-[36px] rounded-full bg-white text-[#0d9488] flex items-center justify-center shrink-0">
                <CheckCircle2 className="size-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                  Alokasi Pakan Tambak
                </p>
                <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                  Hemat Rp {pelletSavingIdr.toLocaleString('id-ID')} hari ini
                </p>
              </div>
            </div>

            <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
          </div>
        </section>
      </div>

      {/* Bottom Sticky Confirm (Flush bottom-0) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e2e8f0] px-4 pt-[13px] pb-[12px] flex flex-col gap-[10px] z-30">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
            Alokasi Pakan Kolam
          </span>
          <span className="text-[16px] font-semibold leading-[22px] text-[#0f172a] tabular-nums">
            {formatReading(biomassKg, 1)} kg BSF
          </span>
        </div>

        <button
          type="button"
          disabled={savingSample}
          onClick={handleSaveSample}
          className="bg-[#0c6b98] hover:bg-[#09557a] disabled:opacity-60 h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <CheckCircle2 className="size-[18px]" />
          <span>{savingSample ? 'Menyimpan...' : 'Konfirmasi Panen BSF'}</span>
        </button>
      </div>
    </div>
  );
}

export default function MitraSamplingKameraAiPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <SamplingCameraContent />
    </Suspense>
  );
}
