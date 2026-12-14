'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Camera,
  CheckCircle2,
  Sparkles,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { hydrateWorkspace } from '@/lib/hydrateWorkspace';

export default function MitraSamplingKameraAiPage() {
  const { bsfBatches, ponds } = useMitraStore();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedBatchId, setSelectedBatchId] = useState(bsfBatches[0]?.id || '');
  const [selectedPondId, setSelectedPondId] = useState(ponds[0]?.id || '');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [analyzing, setAnalyzing] = useState(false);
  const [manualInput, setManualInput] = useState(false);
  const [biomassKg, setBiomassKg] = useState<number>(0);
  const [larvaCount, setLarvaCount] = useState<number>(0);
  const [meanWeightMg, setMeanWeightMg] = useState<number>(0);
  const [recommendations, setRecommendations] = useState<string[]>([]);
  const [aiMode, setAiMode] = useState<string | null>(null);
  const [savingSample, setSavingSample] = useState(false);

  const selectedBatch = bsfBatches.find((b) => b.id === selectedBatchId) || bsfBatches[0];
  const targetPond = ponds.find((p) => p.id === selectedPondId) || ponds[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleAnalyzeSample = async () => {
    if (!selectedFile) {
      toast.error('Pilih atau ambil foto nampan BSF terlebih dahulu.');
      return;
    }

    setAnalyzing(true);
    try {
      const res = await fetch('/api/ai/bsf-photo', {
        method: 'POST',
        headers: { 'Content-Type': selectedFile.type || 'image/jpeg' },
        body: selectedFile,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Analisis foto gagal');
      }

      const json = await res.json();
      const summary = json.summary || {};
      const detected = Number(summary.detected || 0);
      const meanMg = Number(summary.mean_estimated_weight_mg || 0);
      const estKg = Number(summary.analyzed_visible_mass_g || 0) / 1000;

      setLarvaCount(detected);
      setMeanWeightMg(meanMg);
      if (estKg > 0) setBiomassKg(Number(estKg.toFixed(2)));
      setAiMode(json.mode || null);
      if (Array.isArray(json.decision_support?.recommendations)) {
        setRecommendations(json.decision_support.recommendations.map(String));
      }

      toast.success('Sampling Kamera AI selesai & terkalibrasi!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menganalisis foto BSF.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveSample = async () => {
    const batchId = selectedBatch?.id;
    if (!batchId) {
      toast.error('Pilih batch BSF terlebih dahulu.');
      return;
    }
    if (biomassKg <= 0 && larvaCount <= 0) {
      toast.error('Jalankan analisis foto atau masukkan estimasi biomassa.');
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
          aiMode: aiMode || 'MANUAL',
          recommendations,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Gagal menyimpan hasil sampling');
      }
      await hydrateWorkspace(true);
      toast.success(`Hasil sampling untuk ${selectedBatch?.name || batchId} tersimpan ke database!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan hasil sampling.');
    } finally {
      setSavingSample(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header (Figma 437:3591) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 py-3.5 grid grid-cols-12 items-center sticky top-0 z-30">
        <div className="col-span-2">
          <Link
            href="/mitra/bsf"
            aria-label="Kembali ke Sirkular"
            className="size-9 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold text-[#0f172a]">
          Sampling Kamera AI
        </h1>
        <div className="col-span-2" />
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* Batch & Target Pond Selector */}
        <div className="grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[#64748b]">Batch BSF</span>
            <select
              value={selectedBatch?.id || ''}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="h-10 bg-white border border-[#e2e8f0] rounded-xl px-2.5 text-[12px] font-medium text-[#0f172a]"
            >
              {bsfBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[#64748b]">Target Kolam</span>
            <select
              value={targetPond?.id || ''}
              onChange={(e) => setSelectedPondId(e.target.value)}
              className="h-10 bg-white border border-[#e2e8f0] rounded-xl px-2.5 text-[12px] font-medium text-[#0f172a]"
            >
              {ponds.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Section - Pratinjau Kamera AI */}
        <section className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            className="aspect-video relative rounded-2xl overflow-hidden border border-dashed border-[#0c6b98]/40 bg-[#ebf5fa] flex flex-col items-center justify-center cursor-pointer"
          >
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Pratinjau nampan larva BSF"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-center px-4">
                <div className="size-11 rounded-full bg-white flex items-center justify-center text-[#0c6b98] shadow-xs">
                  <Upload className="size-5" />
                </div>
                <p className="text-[12px] font-semibold text-[#0f172a]">
                  Ambil Foto atau Unggah Gambar Nampan BSF
                </p>
                <p className="text-[10px] text-[#64748b]">
                  Ketuk di sini untuk membuka kamera atau memilih berkas
                </p>
              </div>
            )}

            {larvaCount > 0 && (
              <div className="absolute bottom-2.5 inset-x-3 bg-[#0c6b98]/95 border border-white/25 backdrop-blur-md rounded-full px-3 py-1.5 flex items-center justify-center gap-1.5">
                <span className="size-2 rounded-full bg-[#e6f7f4]" />
                <span className="text-[11px] font-medium text-white">
                  {larvaCount} Larva Terdeteksi • Rata-rata {meanWeightMg.toFixed(1)} mg/larva
                </span>
              </div>
            )}
          </div>

          <p className="text-center text-[11px] font-medium text-[#64748b]">
            {selectedBatch ? selectedBatch.name : 'Pilih batch'} • Posisikan nampan di dalam bingkai.
          </p>
        </section>

        {/* Section - Estimasi Biomassa Panen */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-[#64748b]">
              Estimasi Biomassa Panen
            </p>
            {manualInput ? (
              <input
                type="number"
                step="0.1"
                value={biomassKg}
                onChange={(e) => setBiomassKg(Number(e.target.value) || 0)}
                className="w-28 mt-1 h-9 px-2 bg-[#f8fafc] border border-[#0c6b98] rounded-lg text-[18px] font-extrabold text-[#0f172a]"
              />
            ) : (
              <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
                {biomassKg > 0 ? `${biomassKg.toFixed(2).replace('.', ',')} kg` : '— kg'}
              </p>
            )}
            <p className="text-[11px] font-medium text-[#64748b]">
              {meanWeightMg > 0 ? `${(meanWeightMg / 1000).toFixed(3)} g/larva` : 'Menunggu sampling foto'}
              {aiMode ? ` • ${aiMode}` : ''}
            </p>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <button
              type="button"
              onClick={handleAnalyzeSample}
              disabled={analyzing || !selectedFile}
              className="h-9 px-3.5 rounded-full bg-[#0c6b98] disabled:bg-slate-200 disabled:text-slate-500 text-white text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {analyzing ? (
                <RefreshCw className="size-3.5 animate-spin" />
              ) : (
                <Camera className="size-3.5" />
              )}
              <span>{analyzing ? 'Memindai...' : 'Analisis Foto'}</span>
            </button>

            <button
              type="button"
              onClick={() => setManualInput((v) => !v)}
              className="text-[11px] font-medium text-[#0c6b98] underline cursor-pointer"
            >
              {manualInput ? 'Simpan Berat' : 'Input Berat Manual'}
            </button>
          </div>
        </section>

        {/* Section - Alokasi Hasil Panen */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-[14px] font-semibold text-[#0f172a]">
            Alokasi Hasil Panen
          </h2>

          <div className="bg-[#e6f7f4] border border-[#0d9488] rounded-xl p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-full bg-white flex items-center justify-center text-[#0d9488] shrink-0">
                <Sparkles className="size-4" />
              </div>
              <div>
                <p className="text-[13px] font-semibold text-[#0f172a]">
                  Rekomendasi: Tebar ke {targetPond?.name || 'Kolam Aktif'}
                </p>
                <p className="text-[11px] text-[#64748b]">
                  {recommendations[0] || 'Gunakan hasil sampling untuk menyesuaikan porsi pakan maggot BSF.'}
                </p>
              </div>
            </div>
            <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
          </div>

          <button
            type="button"
            onClick={handleSaveSample}
            disabled={savingSample || (!selectedFile && biomassKg <= 0)}
            className="h-11 rounded-full bg-white border border-[#0c6b98] text-[#0c6b98] hover:bg-[#ebf5fa] disabled:opacity-50 text-[13px] font-semibold flex items-center justify-center transition-colors cursor-pointer"
          >
            {savingSample ? 'Menyimpan ke DB...' : 'Simpan Hasil Sampling ke Batch'}
          </button>

          <Link
            href="/mitra/bsf/allocate"
            className="h-12 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[14px] font-semibold flex items-center justify-center transition-colors"
          >
            Lanjutkan Alokasi Pakan
          </Link>
        </section>
      </div>
    </div>
  );
}
