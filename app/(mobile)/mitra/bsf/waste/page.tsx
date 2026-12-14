'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  UtensilsCrossed,
  Store,
  CheckCircle2,
  Minus,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useWastePointStore } from '@/store/useWastePointStore';
import { useAuthStore } from '@/store/useAuthStore';

const WASTE_SOURCES = [
  {
    id: 'src-resto',
    name: 'Resto Bahari',
    subtitle: 'Sayur & lauk • Terverifikasi',
    address: 'Jl. Kertajaya Indah No. 12, Surabaya',
  },
  {
    id: 'src-pasar',
    name: 'Pasar Pucang',
    subtitle: 'Sayur & buah • 1,8 km',
    address: 'Pasar Pucang Anom, Surabaya',
  },
];

export default function MitraSetorSampahPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const submitWaste = useWastePointStore((s) => s.submitWaste);

  const [selectedSourceId, setSelectedSourceId] = useState('src-resto');
  const [customSourceName, setCustomSourceName] = useState('');
  const [customSourceAddress, setCustomSourceAddress] = useState('');
  const [weightKg, setWeightKg] = useState(15);
  const [saving, setSaving] = useState(false);

  const selectedSource =
    WASTE_SOURCES.find((s) => s.id === selectedSourceId) || WASTE_SOURCES[0];
  const estimatedYieldKg = Math.round(weightKg * 0.3 * 10) / 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!currentUser?.id) {
      toast.error('Sesi pengguna tidak ditemukan.');
      return;
    }
    setSaving(true);
    try {
      const sourceName = customSourceName.trim() || selectedSource.name;
      const sourceAddr = customSourceAddress.trim() || selectedSource.address;
      const contrib = await submitWaste({
        contributorUserId: currentUser.id,
        contributorName: `${sourceName} (via Mitra)`,
        contributorRole: 'mitra',
        category: 'sisa_dapur',
        categoryLabel: 'Sisa Dapur & Restoran',
        estimatedKg: weightKg,
        pickupDate: new Date().toISOString().slice(0, 10),
        pickupSlot: '08:00 - 10:00 WIB',
        pickupAddress: sourceAddr,
      });

      toast.success(`Intake limbah ${contrib.id} (${weightKg} kg) tercatat!`, {
        description: `Estimasi konversi maggot BSF ~${estimatedYieldKg} kg.`,
      });
      router.push('/mitra/bsf');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mencatat intake limbah.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header (Figma 437:3517) */}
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
          Setor Sampah Organik
        </h1>
        <div className="col-span-2" />
      </header>

      <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-4">
        {/* Section - Sumber Sampah Organik (Figma 437:3525) */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-[14px] font-semibold text-[#0f172a]">
            Sumber Sampah Organik
          </h2>

          <div className="flex flex-col gap-2.5">
            {WASTE_SOURCES.map((src, idx) => {
              const active = src.id === selectedSourceId;
              const Icon = idx === 0 ? UtensilsCrossed : Store;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setSelectedSourceId(src.id)}
                  className={`p-3 rounded-xl flex items-center justify-between border transition-colors text-left cursor-pointer ${
                    active
                      ? 'bg-[#e6f7f4] border-[#0d9488]'
                      : 'bg-white border-[#e2e8f0]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`size-9 rounded-full flex items-center justify-center ${
                        active ? 'bg-white text-[#0d9488]' : 'bg-[#f1f5f9] text-[#64748b]'
                      }`}
                    >
                      <Icon className="size-4" />
                    </div>
                    <div>
                      <p className="text-[14px] font-semibold text-[#0f172a]">
                        {src.name}
                      </p>
                      <p className="text-[11px] font-medium text-[#64748b]">
                        {src.subtitle}
                      </p>
                    </div>
                  </div>
                  {active && (
                    <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-xl p-3 space-y-2 mt-1">
            <input
              type="text"
              value={customSourceName}
              onChange={(e) => setCustomSourceName(e.target.value)}
              placeholder="Atau tulis nama sumber pemasok lain (opsional)"
              className="w-full h-9 px-3 text-[12px] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg"
            />
            <input
              type="text"
              value={customSourceAddress}
              onChange={(e) => setCustomSourceAddress(e.target.value)}
              placeholder="Alamat pengambilan sumber lain (opsional)"
              className="w-full h-9 px-3 text-[12px] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg"
            />
          </div>
        </section>

        {/* Section - Berat Sampah Organik (Figma 437:3551) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Berat Sampah Organik
            </h2>
            <span className="bg-[#e6f7f4] border border-[#0d9488] rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[#0f172a]">
              Rasio Konversi ~30%
            </span>
          </div>

          <div className="bg-[#f1f5f9] h-12 rounded-full px-1.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setWeightKg((v) => Math.max(5, v - 5))}
              className="size-9 rounded-full bg-white flex items-center justify-center text-[#0f172a] hover:bg-slate-50 cursor-pointer"
              aria-label="Kurangi berat sampah"
            >
              <Minus className="size-4" />
            </button>
            <span className="text-[20px] font-bold text-[#0f172a]">
              {weightKg},0 kg
            </span>
            <button
              type="button"
              onClick={() => setWeightKg((v) => v + 5)}
              className="size-9 rounded-full bg-[#0d9488] flex items-center justify-center text-white hover:bg-[#0b7e73] cursor-pointer"
              aria-label="Tambah berat sampah"
            >
              <Plus className="size-4" />
            </button>
          </div>

          <div className="bg-[#e6f7f4] rounded-xl px-3 py-2.5 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#0f172a]">
              Estimasi Hasil Maggot
            </span>
            <span className="text-[13px] font-bold text-[#0d9488]">
              ~{estimatedYieldKg} kg
            </span>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-xl p-3 space-y-2 mt-1">
            <input
              type="text"
              value={customSourceName}
              onChange={(e) => setCustomSourceName(e.target.value)}
              placeholder="Atau tulis nama sumber pemasok lain (opsional)"
              className="w-full h-9 px-3 text-[12px] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg"
            />
            <input
              type="text"
              value={customSourceAddress}
              onChange={(e) => setCustomSourceAddress(e.target.value)}
              placeholder="Alamat pengambilan sumber lain (opsional)"
              className="w-full h-9 px-3 text-[12px] bg-[#f8fafc] border border-[#e2e8f0] rounded-lg"
            />
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="h-12 rounded-full bg-[#0c6b98] hover:bg-[#09577c] disabled:opacity-60 text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <CheckCircle2 className="size-4" />
          <span>{saving ? 'Menyimpan...' : 'Catat Intake ke Biopond'}</span>
        </button>
      </form>
    </div>
  );
}
