'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Minus, Plus, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading } from '@/lib/format';

const BIOPOND_CODES = ['#BSF-06', '#BSF-04', '#BSF-05'] as const;
const CYCLE_OPTIONS = [12, 14, 16] as const;

export default function MitraNewBsfBatchPage() {
  const router = useRouter();
  const createBsfBatch = useMitraStore((s) => s.createBsfBatch);

  const [biopondCode, setBiopondCode] = useState<string>('#BSF-06');
  const [wasteKg, setWasteKg] = useState<number>(40);
  const [cycleDays, setCycleDays] = useState<number>(14);
  const [submitting, setSubmitting] = useState(false);

  const estMaggotKg = Number((wasteKg * 0.3).toFixed(1));

  const handleSubmit = async () => {
    if (wasteKg <= 0) return;
    setSubmitting(true);
    try {
      const batch = await createBsfBatch({
        biopondCode: biopondCode.replace('#', ''),
        organicInputTotalKg: wasteKg,
      });
      toast.success(`Batch ${batch.id} berhasil dimulai!`, {
        description: `Biopond ${biopondCode} (${cycleDays} hari) siap konversi ${wasteKg} kg limbah.`,
      });
      router.push('/mitra/bsf');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal membuat batch BSF baru'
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
          Buat Batch BSF Baru
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Section - Pilih Biopond */}
        <section className="flex flex-col gap-2">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Pilih Biopond
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {BIOPOND_CODES.map((code) => {
              const active = biopondCode === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setBiopondCode(code)}
                  className={`h-[40px] rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0c6b98] text-white'
                      : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                  }`}
                >
                  {code}
                </button>
              );
            })}
          </div>
        </section>

        {/* Section - Media Limbah Awal */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[17px] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
              Media Limbah Awal
            </h2>
            <span className="bg-[#e6f7f4] border border-[#0d9488] rounded-full px-[11px] py-[3px] text-[11px] font-medium text-[#0f172a]">
              Konversi ~30%
            </span>
          </div>

          <div className="bg-[#f1f5f9] h-[48px] rounded-full px-[6px] flex items-center justify-between">
            <button
              type="button"
              onClick={() => setWasteKg((v) => Math.max(10, v - 5))}
              aria-label="Kurangi berat limbah"
              className="bg-white size-[36px] rounded-full flex items-center justify-center text-[#0f172a] cursor-pointer shadow-xs"
            >
              <Minus className="size-5" />
            </button>

            <span className="text-[20px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
              {wasteKg} kg
            </span>

            <button
              type="button"
              onClick={() => setWasteKg((v) => Math.min(300, v + 5))}
              aria-label="Tambah berat limbah"
              className="bg-[#0d9488] size-[36px] rounded-full flex items-center justify-center text-white cursor-pointer"
            >
              <Plus className="size-5" />
            </button>
          </div>

          <div className="bg-[#e6f7f4] rounded-[12px] px-3 py-[10px] flex items-center justify-between">
            <span className="text-[11px] font-medium text-[#0f172a]">
              Target Panen Maggot
            </span>
            <span className="text-[14px] font-semibold text-[#0f172a] tabular-nums">
              +{formatReading(estMaggotKg, 1)} kg • {cycleDays} hari
            </span>
          </div>
        </section>

        {/* Section - Target Siklus Panen */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[17px] flex flex-col gap-[10px]">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Target Siklus Panen
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {CYCLE_OPTIONS.map((days) => {
              const active = cycleDays === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => setCycleDays(days)}
                  className={`h-[40px] rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0f172a] text-white'
                      : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                  }`}
                >
                  {days} Hari
                </button>
              );
            })}
          </div>

          <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
            Alokasi otomatis untuk penghematan pakan Kolam 1 &amp; 3.
          </p>
        </section>
      </div>

      {/* Floating Bottom Confirm (Flush bottom-0) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e2e8f0] px-4 pt-[13px] pb-[12px] flex flex-col gap-2 z-30">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
            Estimasi Penghematan Pelet
          </span>
          <span className="text-[14px] font-semibold leading-[20px] text-[#0c6b98]">
            ~30% biaya pakan
          </span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleSubmit}
          className="bg-[#0c6b98] hover:bg-[#09557a] disabled:opacity-60 h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <CheckCircle2 className="size-[18px]" />
          <span>{submitting ? 'Memulai...' : 'Mulai Batch BSF'}</span>
        </button>
      </div>
    </div>
  );
}
