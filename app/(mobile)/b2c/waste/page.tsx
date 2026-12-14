'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  ChevronLeft,
  MapPin,
  Minus,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { POINTS_PER_KG } from '@/lib/constants';

const DROP_POINTS = [
  {
    id: 'dp-superindo',
    name: 'Superindo Poin',
    address: 'Jl. Arif Rahman Hakim · 1,1 km',
    slot: 'Drop Point Mandiri (08:00 - 21:00 WIB)',
  },
  {
    id: 'dp-keputih',
    name: 'Bank Sampah Keputih',
    address: 'Keputih Tegal · 1,8 km',
    slot: 'Drop Point Mitra (08:00 - 16:00 WIB)',
  },
  {
    id: 'dp-kurir',
    name: 'Jemput Kurir Fiscycle',
    address: 'Jl. Manyar Kertoarjo No. 21, Surabaya',
    slot: 'Penjemputan Pagi (08:00 - 10:00 WIB)',
  },
];

export default function B2CWasteDropPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const currentUser = useAuthStore((s) => s.currentUser);
  const submitWaste = useWastePointStore((s) => s.submitWaste);

  const dropOptions = DROP_POINTS.map((d) =>
    d.id === 'dp-kurir' && currentUser?.address
      ? { ...d, address: currentUser.address }
      : d
  );

  const [selectedDropId, setSelectedDropId] = useState(DROP_POINTS[0].id);
  const [weightKg, setWeightKg] = useState(3);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeDrop =
    dropOptions.find((d) => d.id === selectedDropId) ?? dropOptions[0];
  const estimatedPoints = Math.round(weightKg * POINTS_PER_KG);

  const handleConfirm = async () => {
    if (submitting) return;
    if (!currentUser?.id) {
      toast.error('Sesi akun tidak ditemukan.');
      return;
    }

    setSubmitting(true);
    try {
      const tomorrowIso = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const created = await submitWaste({
        contributorUserId: currentUser.id,
        contributorName: currentUser.name,
        contributorRole: 'b2c',
        category: 'sisa_dapur',
        categoryLabel: 'Sisa Dapur Rumah Tangga',
        estimatedKg: weightKg,
        pickupDate: tomorrowIso,
        pickupSlot: activeDrop.slot,
        pickupAddress: `${activeDrop.name} (${activeDrop.address})`,
      });

      toast.success(
        `Setoran ${created.id} (${weightKg} kg) tercatat! Menunggu verifikasi Drop Point.`
      );
      router.push('/b2c/wallet');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mencatat setoran sampah.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-44">
      {/* Top Header Bar (Figma 437:5167) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-5 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="size-10 rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a]"
          aria-label="Kembali"
        >
          <ChevronLeft className="size-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#0f172a]">
          Setor Sampah Organik
        </h1>
        <div className="size-10" />
      </header>

      <div className="px-5 pt-4 space-y-3.5">
        {/* Titik Setor Terdekat (Figma 437:5175) */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-3.5 space-y-2.5">
          <h2 className="text-[17px] font-bold text-[#0f172a]">
            Titik Setor Terdekat
          </h2>

          <div className="space-y-2">
            {dropOptions.map((point) => {
              const selected = point.id === selectedDropId;
              return (
                <button
                  key={point.id}
                  type="button"
                  onClick={() => setSelectedDropId(point.id)}
                  className={`w-full text-left rounded-xl px-3.5 py-3 flex items-center gap-3 border transition ${
                    selected
                      ? 'bg-[#eff6ff] border-[1.5px] border-[#00629b]'
                      : 'bg-[#f8fafc] border-[#e8eef3]'
                  }`}
                >
                  <MapPin
                    className={`size-5 shrink-0 ${
                      selected ? 'text-[#00629b]' : 'text-[#64748b]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[14.5px] font-bold text-[#0f172a]">
                      {point.name}
                    </p>
                    <p className="text-[12.5px] font-medium text-[#64748b] truncate">
                      {point.address}
                    </p>
                  </div>
                  {selected && (
                    <CheckCircle2 className="size-5 text-[#00629b] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Berat Sampah Organik (Figma 437:5194) */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-3.5 space-y-2.5">
          <h2 className="text-[17px] font-bold text-[#0f172a]">
            Berat Sampah Organik
          </h2>

          <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl p-2 flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setWeightKg((w) => Math.max(0.5, Number((w - 0.5).toFixed(1))))
              }
              className="size-12 rounded-xl bg-white border border-[#e8eef3] flex items-center justify-center text-[#0f172a]"
              aria-label="Kurangi berat"
            >
              <Minus className="size-5" />
            </button>

            <span className="text-[30px] font-extrabold text-[#0f172a] tracking-tight">
              {weightKg.toString().replace('.', ',')} kg
            </span>

            <button
              type="button"
              onClick={() =>
                setWeightKg((w) => Math.min(25, Number((w + 0.5).toFixed(1))))
              }
              className="size-12 rounded-xl bg-[#0d9488] text-white flex items-center justify-center"
              aria-label="Tambah berat"
            >
              <Plus className="size-5" />
            </button>
          </div>

          <p className="text-[13px] text-[#64748b]">
            Sisa sayur, buah, atau makanan rumah tangga tanpa kemasan plastik.
          </p>
        </div>

        {/* Foto Sampah (Opsional) */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-3.5 space-y-2.5">
          <p className="text-[15px] font-semibold text-[#0f172a]">
            Foto Sampah (Opsional)
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setPhotoPreview(URL.createObjectURL(file));
              toast.success('Foto sampah organik dilampirkan');
            }}
            className="hidden"
          />

          {photoPreview ? (
            <div className="space-y-2">
              <div className="relative h-28 w-full rounded-xl overflow-hidden border border-[#e8eef3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="Pratinjau foto sampah organik"
                  className="w-full h-full object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => setPhotoPreview(null)}
                className="text-[12px] font-semibold text-rose-600"
              >
                Hapus foto
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-[#f8fafc] border border-dashed border-[#cbd5e1] rounded-xl px-4 py-4 text-center space-y-1 hover:border-[#00629b] transition"
            >
              <p className="text-[13px] font-semibold text-[#00629b]">
                + Tambah Foto Sampah
              </p>
              <p className="text-[11px] text-[#64748b]">
                JPG / PNG · bantu verifikasi titik setor
              </p>
            </button>
          )}
        </div>
      </div>

      {/* Fixed Drop Footer (Figma 437:5210) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-6 pt-3 pb-7 space-y-3 z-30">
        <div className="flex items-baseline justify-between">
          <span className="text-[15px] font-medium text-[#64748b]">
            Estimasi Eco-Points
          </span>
          <span className="text-[26px] font-extrabold text-[#0d9488] leading-none">
            +{estimatedPoints} Poin
          </span>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={submitting}
          className="w-full h-14 rounded-2xl bg-[#00629b] hover:bg-[#005282] disabled:opacity-60 text-white text-[16px] font-bold transition active:scale-[0.99]"
        >
          {submitting ? 'Menyimpan...' : 'Konfirmasi Setoran'}
        </button>
      </div>
    </div>
  );
}
