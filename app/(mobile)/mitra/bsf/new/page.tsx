'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Minus, Plus, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';

const BIOPOND_OPTIONS = ['#BSF-06', '#BSF-04', '#BSF-05'];

export default function MitraNewBsfBatchPage() {
  const router = useRouter();
  const createBsfBatch = useMitraStore((s) => s.createBsfBatch);

  const [selectedBiopond, setSelectedBiopond] = useState('#BSF-06');
  const [wasteKg, setWasteKg] = useState(40);
  const [saving, setSaving] = useState(false);

  const targetYieldKg = Math.round(wasteKg * 0.3);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const batch = await createBsfBatch({
        biopondCode: selectedBiopond.replace('#', ''),
        organicInputTotalKg: wasteKg,
      });
      toast.success(`${batch.name} (${batch.id}) berhasil dibuat!`, {
        description: `Media awal ${wasteKg} kg · Target panen ${targetYieldKg} kg maggot.`,
      });
      router.push('/mitra/bsf');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat batch BSF.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header (Figma 437:2292) */}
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
          Buat Batch BSF Baru
        </h1>
        <div className="col-span-2" />
      </header>

      <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4">
        {/* Section - Pilih Biopond (Figma 437:2300) */}
        <section className="flex flex-col gap-2">
          <h2 className="text-[14px] font-semibold text-[#0f172a]">
            Pilih Biopond
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {BIOPOND_OPTIONS.map((bp) => (
              <button
                key={bp}
                type="button"
                onClick={() => setSelectedBiopond(bp)}
                className={`h-10 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                  selectedBiopond === bp
                    ? 'bg-[#0c6b98] text-white'
                    : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                }`}
              >
                {bp}
              </button>
            ))}
          </div>
        </section>

        {/* Section - Media Limbah Awal (Figma 437:2310) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Media Limbah Awal
            </h2>
            <span className="bg-[#e6f7f4] border border-[#0d9488] rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[#0f172a]">
              Konversi ~30%
            </span>
          </div>

          <div className="bg-[#f1f5f9] h-12 rounded-full px-1.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setWasteKg((v) => Math.max(10, v - 5))}
              className="size-9 rounded-full bg-white flex items-center justify-center text-[#0f172a] hover:bg-slate-50 cursor-pointer"
              aria-label="Kurangi berat limbah"
            >
              <Minus className="size-4" />
            </button>
            <span className="text-[20px] font-bold text-[#0f172a]">
              {wasteKg} kg
            </span>
            <button
              type="button"
              onClick={() => setWasteKg((v) => v + 5)}
              className="size-9 rounded-full bg-[#0d9488] flex items-center justify-center text-white hover:bg-[#0b7e73] cursor-pointer"
              aria-label="Tambah berat limbah"
            >
              <Plus className="size-4" />
            </button>
          </div>

          <div className="bg-[#e6f7f4] rounded-xl px-3 py-2.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#0f172a]">
              Target Panen Maggot
            </span>
            <span className="text-[13px] font-bold text-[#0d9488]">
              ~{targetYieldKg} kg
            </span>
          </div>
        </section>

        <button
          type="submit"
          className="h-12 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="size-4" />
          <span>Mulai Siklus Biokonversi</span>
        </button>
      </form>
    </div>
  );
}
