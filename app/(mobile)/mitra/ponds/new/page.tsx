'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import type { FishSpecies } from '@/lib/types';

const SPECIES_OPTIONS: Array<{ value: FishSpecies; label: string }> = [
  { value: 'Nila', label: 'Nila Merah' },
  { value: 'Lele', label: 'Lele' },
  { value: 'Bandeng', label: 'Bandeng' },
  { value: 'Udang Vaname', label: 'Vaname' },
];

export default function MitraNewPondPage() {
  const router = useRouter();
  const { farm, ponds, addPondDuringOnboarding } = useMitraStore();

  const [name, setName] = useState(`Kolam ${ponds.length + 1}`);
  const [species, setSpecies] = useState<FishSpecies>('Nila');
  const [population, setPopulation] = useState('3500');
  const [areaText, setAreaText] = useState('400');
  const [depthText, setDepthText] = useState('1.5');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!name.trim()) {
      toast.error('Nama kolam wajib diisi');
      return;
    }

    const pondNum = (ponds.length % 6) + 1;
    setSaving(true);
    try {
      await addPondDuringOnboarding({
        farmId: farm.id,
        name: name.trim(),
        species,
        status: 'Baik',
        areaM2: Number(areaText) || 400,
        depthM: Number(depthText) || 1.5,
        stockedDate: new Date().toISOString().slice(0, 10),
        initialPopulation: Number(population) || 3500,
        cycleDay: 1,
        cycleStage: 'Tebar Benih',
        imageUrl: `/images/pond-${pondNum}.jpg`,
      });

      toast.success(`${name.trim()} berhasil ditambahkan ke ${farm.name || 'tambak Anda'}!`);
      router.push('/mitra/ponds');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menambah kolam.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header - Clean Daylight Top Bar (Figma 437:3281) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 py-3.5 grid grid-cols-12 items-center sticky top-0 z-30">
        <div className="col-span-2">
          <Link
            href="/mitra/ponds"
            aria-label="Kembali ke Kolam"
            className="size-9 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold text-[#0f172a]">
          Tambah Kolam Baru
        </h1>
        <div className="col-span-2" />
      </header>

      <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4">
        <div className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[#0f172a]">Nama Kolam</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-11 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] text-[#0f172a] outline-none focus:border-[#0c6b98]"
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-medium text-[#0f172a]">
              Komoditas Ikan
            </span>
            <div className="grid grid-cols-2 gap-2">
              {SPECIES_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSpecies(opt.value)}
                  className={`h-10 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${
                    species === opt.value
                      ? 'bg-[#0c6b98] text-white'
                      : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#0f172a]">
                Tebar (ekor)
              </span>
              <input
                type="number"
                min={100}
                value={population}
                onChange={(e) => setPopulation(e.target.value)}
                className="h-11 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] text-[#0f172a] outline-none focus:border-[#0c6b98]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[#0f172a]">
                Luas Kolam (m²)
              </span>
              <input
                type="number"
                min={50}
                value={areaText}
                onChange={(e) => setAreaText(e.target.value)}
                className="h-11 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] text-[#0f172a] outline-none focus:border-[#0c6b98]"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-[#0f172a]">
              Kedalaman Air (m)
            </span>
            <input
              type="number"
              step="0.1"
              min={0.5}
              value={depthText}
              onChange={(e) => setDepthText(e.target.value)}
              className="h-11 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] text-[#0f172a] outline-none focus:border-[#0c6b98]"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="h-12 rounded-full bg-[#0c6b98] hover:bg-[#09577c] disabled:opacity-60 text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="size-4" />
          <span>{saving ? 'Menyimpan...' : 'Simpan & Aktifkan Kolam'}</span>
        </button>
      </form>
    </div>
  );
}
