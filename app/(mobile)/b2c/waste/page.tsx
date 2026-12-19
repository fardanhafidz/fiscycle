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
    slot: '08:00 - 21:00 WIB',
  },
  {
    id: 'dp-keputih',
    name: 'Bank Sampah Keputih',
    address: 'Keputih Tegal · 1,8 km',
    slot: '08:00 - 16:00 WIB',
  },
];

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        const maxSide = 600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function getTomorrowIsoDate(): string {
  const next = new Date();
  next.setDate(next.getDate() + 1);
  return next.toISOString().slice(0, 10);
}

export default function B2CWasteDropPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const currentUser = useAuthStore((s) => s.currentUser);
  const submitWaste = useWastePointStore((s) => s.submitWaste);

  const [selectedDropId, setSelectedDropId] = useState(DROP_POINTS[0].id);
  const [weightKg, setWeightKg] = useState(3);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeDrop =
    DROP_POINTS.find((d) => d.id === selectedDropId) ?? DROP_POINTS[0];
  const estimatedPoints = Math.round(weightKg * POINTS_PER_KG);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
      toast.success('Foto sampah organik siap dikirim');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat foto.');
    }
  };

  const handleConfirm = async () => {
    if (submitting) return;
    if (!currentUser?.id) {
      toast.error('Sesi akun tidak ditemukan.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitWaste({
        contributorUserId: currentUser.id,
        contributorName: currentUser.name,
        contributorRole: 'b2c',
        category: 'sisa_dapur',
        categoryLabel: 'Sisa Dapur Rumah Tangga',
        estimatedKg: weightKg,
        pickupDate: getTomorrowIsoDate(),
        pickupSlot: activeDrop.slot,
        pickupAddress: `${activeDrop.name} (${activeDrop.address})`,
        photoUrl: photoDataUrl ?? undefined,
      });

      toast.success(
        `Setoran ${created.id} (${weightKg} kg) tercatat! Menunggu verifikasi.`
      );
      router.push('/b2c/wallet');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal mencatat setoran sampah.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-[166px]">
      {/* Top Header Bar (Figma 437:5167) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-[20px] py-[12px] flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Kembali"
          className="size-[40px] rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a] cursor-pointer"
        >
          <ChevronLeft className="size-[20px]" />
        </button>
        <h1 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Setor Sampah Organik
        </h1>
        <div className="size-[40px]" />
      </header>

      <div className="px-[20px] pt-[16px] flex flex-col gap-[12px]">
        {/* Titik Setor Terdekat (Figma 437:5175) */}
        <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[14px] flex flex-col gap-[10px]">
          <h2 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
            Titik Setor Terdekat
          </h2>

          <div className="flex flex-col gap-[10px]">
            {DROP_POINTS.map((point) => {
              const selected = point.id === selectedDropId;
              return (
                <button
                  key={point.id}
                  type="button"
                  onClick={() => setSelectedDropId(point.id)}
                  className={`w-full text-left rounded-[12px] px-[14px] py-[12px] flex items-center gap-[12px] cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#eff6ff] border-[1.5px] border-[#00629b]'
                      : 'bg-[#f8fafc] border border-[#e8eef3]'
                  }`}
                >
                  <MapPin
                    className={`size-[20px] shrink-0 ${
                      selected ? 'text-[#00629b]' : 'text-[#64748b]'
                    }`}
                  />
                  <div className="flex-1 min-w-0 flex flex-col gap-[2px]">
                    <p
                      className={`text-[15px] leading-[20px] text-[#0f172a] truncate ${
                        selected ? 'font-bold' : 'font-semibold'
                      }`}
                    >
                      {point.name}
                    </p>
                    <p className="text-[13px] font-medium leading-[18px] text-[#64748b] truncate">
                      {point.address}
                    </p>
                  </div>
                  {selected && (
                    <CheckCircle2 className="size-[22px] text-[#00629b] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Berat Sampah Organik (Figma 437:5194) */}
        <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[14px] flex flex-col gap-[10px]">
          <h2 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
            Berat Sampah Organik
          </h2>

          <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-[12px] p-[8px] flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setWeightKg((w) => Math.max(0.5, Number((w - 0.5).toFixed(1))))
              }
              aria-label="Kurangi berat"
              className="size-[48px] rounded-[12px] bg-white border border-[#e8eef3] flex items-center justify-center text-[#0f172a] cursor-pointer"
            >
              <Minus className="size-[20px]" />
            </button>

            <span className="text-[30px] font-extrabold leading-[36px] text-[#0f172a] tabular-nums">
              {weightKg.toFixed(1).replace('.', ',')} kg
            </span>

            <button
              type="button"
              onClick={() =>
                setWeightKg((w) => Math.min(25, Number((w + 0.5).toFixed(1))))
              }
              aria-label="Tambah berat"
              className="size-[48px] rounded-[12px] bg-[#0d9488] text-white flex items-center justify-center cursor-pointer"
            >
              <Plus className="size-[20px]" />
            </button>
          </div>

          <p className="text-[13px] leading-[19px] text-[#64748b]">
            Sisa sayur, buah, atau makanan rumah tangga tanpa kemasan plastik.
          </p>
        </section>

        {/* Foto Sampah (Opsional) (Figma 437:5205) */}
        <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[14px] flex flex-col gap-[10px]">
          <h2 className="text-[15px] font-semibold leading-[20px] text-[#0f172a]">
            Foto Sampah (Opsional)
          </h2>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {photoDataUrl ? (
            <div className="flex flex-col gap-2">
              <div className="h-[112px] w-full rounded-[12px] overflow-hidden border border-[#e8eef3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoDataUrl}
                  alt="Pratinjau foto sampah organik"
                  className="size-full object-cover"
                />
              </div>
              <button
                type="button"
                onClick={() => setPhotoDataUrl(null)}
                className="text-[12px] font-semibold text-rose-600 self-start cursor-pointer"
              >
                Hapus foto
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-[#f8fafc] border border-dashed border-[#cbd5e1] rounded-[12px] px-[16px] py-[18px] flex flex-col items-center justify-center gap-[4px] hover:border-[#00629b] cursor-pointer transition-colors"
            >
              <span className="text-[13px] font-semibold leading-[18px] text-[#00629b]">
                + Tambah Foto Sampah
              </span>
              <span className="text-[11px] leading-[15px] text-[#64748b]">
                JPG / PNG · bantu verifikasi titik setor
              </span>
            </button>
          )}
        </section>
      </div>

      {/* Fixed Drop Footer (Figma 437:5210) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-[24px] pt-[12px] pb-[28px] h-[146px] flex flex-col gap-[16px] z-30">
        <div className="flex items-baseline justify-between">
          <span className="text-[15px] font-medium leading-[20px] text-[#64748b]">
            Estimasi Eco-Points
          </span>
          <span className="text-[26px] font-extrabold leading-[32px] text-[#0d9488] tabular-nums">
            +{estimatedPoints} Poin
          </span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleConfirm}
          className="w-full h-[58px] rounded-[16px] bg-[#00629b] hover:bg-[#005282] disabled:opacity-60 text-white text-[16px] font-bold leading-[22px] cursor-pointer transition-colors"
        >
          {submitting ? 'Menyimpan Setoran...' : 'Konfirmasi Setoran'}
        </button>
      </div>
    </div>
  );
}
