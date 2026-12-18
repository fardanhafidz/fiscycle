'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Utensils,
  Store,
  CheckCircle2,
  Minus,
  Plus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatReading } from '@/lib/format';

interface WasteSourceOption {
  id: string;
  name: string;
  subtitle: string;
  address: string;
}

const WASTE_SOURCES: WasteSourceOption[] = [
  {
    id: 'abc-resto',
    name: 'ABC Restaurant',
    subtitle: 'Sayur & lauk • Terverifikasi',
    address: 'Jl. Raya Darmo No. 88, Surabaya',
  },
  {
    id: 'pasar-pucang',
    name: 'Pasar Pucang',
    subtitle: 'Sayur & buah • 1,8 km',
    address: 'Jl. Pucang Anom, Surabaya',
  },
];

export default function MitraSetorSampahOrganikPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const submitWaste = useWastePointStore((s) => s.submitWaste);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string>(
    WASTE_SOURCES[0].id
  );
  const [weightKg, setWeightKg] = useState<number>(15.0);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedSource =
    WASTE_SOURCES.find((s) => s.id === selectedSourceId) ?? WASTE_SOURCES[0];
  const estimatedMaggotKg = Number((weightKg * 0.3).toFixed(1));

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    setPhotoPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (weightKg <= 0) return;
    setSubmitting(true);
    try {
      await submitWaste({
        contributorUserId: currentUser?.id ?? 'USR-MITRA-01',
        contributorName: selectedSource.name,
        contributorRole: 'mitra',
        category: 'sisa_dapur',
        categoryLabel: 'Sisa Dapur & Organik',
        estimatedKg: weightKg,
        pickupDate: '2026-11-12',
        pickupSlot: '08:00 - 10:00 WIB',
        pickupAddress: selectedSource.address,
        photoUrl: photoPreviewUrl ?? undefined,
      });
      toast.success(`Setoran ${formatReading(weightKg, 1)} kg berhasil dicatat!`, {
        description: `Est. hasil +${formatReading(estimatedMaggotKg, 1)} kg maggot BSF.`,
      });
      router.push('/mitra/bsf');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal mengirim setoran sampah'
      );
    } finally {
      setSubmitting(false);
    }
  };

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
          Setor Sampah Organik
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Section - Sumber Sampah Organik */}
        <section className="flex flex-col gap-3">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Sumber Sampah Organik
          </h2>

          <div className="flex flex-col gap-[10px]">
            {WASTE_SOURCES.map((src, idx) => {
              const selected = selectedSourceId === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setSelectedSourceId(src.id)}
                  className={`w-full rounded-[12px] p-[13px] flex items-center justify-between text-left cursor-pointer transition-colors ${
                    selected
                      ? 'bg-[#e6f7f4] border border-[#0d9488]'
                      : 'bg-white border border-[#e2e8f0]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`size-[36px] rounded-full flex items-center justify-center shrink-0 ${
                        selected
                          ? 'bg-white text-[#0d9488]'
                          : 'bg-[#f1f5f9] text-[#64748b]'
                      }`}
                    >
                      {idx === 0 ? (
                        <Utensils className="size-[18px]" />
                      ) : (
                        <Store className="size-[18px]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                        {src.name}
                      </p>
                      <p
                        className={`text-[11px] font-medium leading-[16px] truncate ${
                          selected ? 'text-[#0f172a]' : 'text-[#64748b]'
                        }`}
                      >
                        {src.subtitle}
                      </p>
                    </div>
                  </div>

                  {selected && (
                    <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section - Berat Sampah Organik */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[17px] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
              Berat Sampah Organik
            </h2>
            <span className="bg-[#e6f7f4] border border-[#0d9488] rounded-full px-[11px] py-[3px] text-[11px] font-medium text-[#0f172a] shrink-0">
              Rasio Konversi ~30%
            </span>
          </div>

          <div className="bg-[#f1f5f9] h-[48px] rounded-full px-[6px] flex items-center justify-between">
            <button
              type="button"
              onClick={() =>
                setWeightKg((v) => Math.max(1, Number((v - 1).toFixed(1))))
              }
              aria-label="Kurangi berat sampah"
              className="bg-white size-[36px] rounded-full flex items-center justify-center text-[#0f172a] cursor-pointer shadow-xs"
            >
              <Minus className="size-5" />
            </button>

            <span className="text-[20px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
              {formatReading(weightKg, 1)} kg
            </span>

            <button
              type="button"
              onClick={() =>
                setWeightKg((v) => Math.min(200, Number((v + 1).toFixed(1))))
              }
              aria-label="Tambah berat sampah"
              className="bg-[#0d9488] size-[36px] rounded-full flex items-center justify-center text-white cursor-pointer"
            >
              <Plus className="size-5" />
            </button>
          </div>
        </section>

        {/* Section - Foto Verifikasi */}
        <section className="flex flex-col gap-2">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Foto Verifikasi
          </h2>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full bg-white border border-dashed border-[#0d9488] rounded-[16px] py-[25px] px-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:bg-[#e6f7f4]/30 transition-colors"
          >
            {photoPreviewUrl ? (
              <div className="flex flex-col items-center gap-2">
                <img
                  src={photoPreviewUrl}
                  alt="Preview wadah sampah"
                  className="h-[64px] w-[96px] object-cover rounded-[10px] border border-[#e2e8f0]"
                />
                <span className="text-[11px] font-medium text-[#0d9488]">
                  {photoName ?? 'Foto terlampir'} • Ketuk untuk ganti
                </span>
              </div>
            ) : (
              <>
                <svg
                  viewBox="0 0 56 44"
                  className="w-[56px] h-[44px]"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="6"
                    y="14"
                    width="44"
                    height="24"
                    rx="6"
                    fill="#e6f7f4"
                    stroke="#0d9488"
                    strokeWidth="2"
                  />
                  <path
                    d="M16 14L22 6H34L40 14"
                    stroke="#0c6b98"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="28" cy="26" r="5" stroke="#0c6b98" strokeWidth="2" />
                </svg>
                <span className="text-[11px] font-medium leading-[16px] text-[#0f172a] text-center">
                  Ambil foto wadah sampah
                </span>
              </>
            )}
          </button>
        </section>
      </div>

      {/* Floating Bottom Summary & Confirm (Flush bottom-0) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e2e8f0] px-4 pt-[13px] pb-[12px] flex flex-col gap-[10px] z-30">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
            Estimasi Hasil BSF
          </span>
          <span className="text-[16px] font-semibold leading-[22px] text-[#0c6b98] tabular-nums">
            +{formatReading(estimatedMaggotKg, 1)} kg maggot
          </span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="bg-[#0c6b98] hover:bg-[#09557a] disabled:opacity-60 h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <CheckCircle2 className="size-[18px]" />
          <span>{submitting ? 'Menyimpan...' : 'Konfirmasi Setoran'}</span>
        </button>
      </div>
    </div>
  );
}
