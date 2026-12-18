'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  Fish,
  CheckCircle2,
  Minus,
  Plus,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatDateId, formatRupiah } from '@/lib/format';

function HarvestFulfillContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const offerIdParam = searchParams.get('offerId');

  const ponds = useMitraStore((s) => s.ponds);
  const allocationOffers = useMitraStore((s) => s.allocationOffers);
  const respondToAllocation = useMitraStore((s) => s.respondToAllocation);

  const activeOffer = useMemo(() => {
    if (offerIdParam) {
      const found = allocationOffers.find((o) => o.id === offerIdParam);
      if (found) return found;
    }
    return (
      allocationOffers.find((o) => o.status === 'Ditawarkan') ??
      allocationOffers[0] ??
      null
    );
  }, [allocationOffers, offerIdParam]);

  const sourcePond = useMemo(() => {
    if (activeOffer) {
      const match = ponds.find((p) => p.id === activeOffer.pondId);
      if (match) return match;
    }
    return (
      ponds.find((p) => p.harvest.readinessStatus === 'Siap Panen') ?? ponds[0]
    );
  }, [activeOffer, ponds]);

  const unitPriceIdr = activeOffer?.pricePerKgIdr ?? 29000;

  const maxStockKg = sourcePond?.harvest.estimatedBiomassKg ?? 480;
  const [volumeKg, setVolumeKg] = useState<number>(
    activeOffer?.allocatedKg ?? 120
  );
  const [submitting, setSubmitting] = useState(false);

  const remainingStockKg = Math.max(0, maxStockKg - volumeKg);
  const totalPayoutIdr = volumeKg * unitPriceIdr;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      if (activeOffer) {
        await respondToAllocation(activeOffer.id, true);
      }
      toast.success('Pengiriman panen dikonfirmasi!', {
        description: `${volumeKg} kg ${activeOffer?.species ?? 'Nila'} dijadwalkan untuk ${activeOffer?.buyerName ?? 'Buyer'}.`,
      });
      router.push('/mitra/harvest');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal mengonfirmasi pengiriman'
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
            href="/mitra/harvest"
            aria-label="Kembali ke Pasar dan Penjualan"
            className="size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Penuhi Supply Buyer
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Section - Detail Permintaan Buyer */}
        <section className="bg-[#e6f7f4] rounded-[16px] p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
              {activeOffer?.buyerName ?? 'ABC Restaurant'}
            </span>
            <span className="bg-white px-[10px] py-[2px] rounded-full text-[11px] font-medium text-[#0f172a]">
              2,4 km
            </span>
          </div>

          <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a] tabular-nums">
            {activeOffer?.allocatedKg ?? 120} kg {activeOffer?.species ?? 'Nila'}
          </p>

          <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
            Harga sepakat {formatRupiah(unitPriceIdr)}/kg • Ambil{' '}
            {activeOffer ? formatDateId(activeOffer.targetHarvestDate) : '18 Nov'}
          </p>
        </section>

        {/* Section - Sumber Panen Kolam */}
        <section className="flex flex-col gap-2">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Sumber Panen Kolam
          </h2>

          {sourcePond && (
            <div className="bg-white border border-[#0d9488] rounded-[12px] p-[13px] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-[36px] rounded-full bg-[#e6f7f4] text-[#0d9488] flex items-center justify-center shrink-0">
                  <Fish className="size-[18px]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                    {sourcePond.name} • {sourcePond.species}
                  </p>
                  <p className="text-[11px] font-medium leading-[16px] text-[#64748b] truncate">
                    Est. siap panen {maxStockKg} kg • Bobot{' '}
                    {sourcePond.harvest.avgWeightG} g
                  </p>
                </div>
              </div>

              <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
            </div>
          )}
        </section>

        {/* Section - Volume Panen Dikirim */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[17px] flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
              Volume Panen Dikirim
            </h2>
            <span className="text-[11px] font-medium leading-[16px] text-[#64748b] tabular-nums">
              Sisa stok {remainingStockKg} kg
            </span>
          </div>

          <div className="bg-[#f1f5f9] h-[48px] rounded-full px-[6px] flex items-center justify-between">
            <button
              type="button"
              onClick={() => setVolumeKg((v) => Math.max(10, v - 10))}
              aria-label="Kurangi volume"
              className="bg-white size-[36px] rounded-full flex items-center justify-center text-[#0f172a] cursor-pointer shadow-xs"
            >
              <Minus className="size-5" />
            </button>

            <span className="text-[20px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
              {volumeKg} kg
            </span>

            <button
              type="button"
              onClick={() => setVolumeKg((v) => Math.min(maxStockKg, v + 10))}
              aria-label="Tambah volume"
              className="bg-[#0d9488] size-[36px] rounded-full flex items-center justify-center text-white cursor-pointer"
            >
              <Plus className="size-5" />
            </button>
          </div>
        </section>

        {/* Section - Jadwal Pengambilan */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-[10px] min-w-0">
            <Truck className="size-5 text-[#0c6b98] shrink-0" />
            <div className="min-w-0">
              <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                Ambil di Tambak •{' '}
                {activeOffer ? formatDateId(activeOffer.targetHarvestDate) : '18 Nov'}
              </p>
              <p className="text-[11px] font-medium leading-[16px] text-[#64748b] truncate">
                07:00 WIB • Armada Buyer
              </p>
            </div>
          </div>

          <span className="bg-[#e6f7f4] px-[10px] py-[2px] rounded-full text-[11px] font-medium text-[#0f172a] shrink-0">
            Siap
          </span>
        </section>
      </div>

      {/* Floating Bottom Summary & Confirm (Flush bottom-0) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e2e8f0] px-4 pt-[13px] pb-[12px] flex flex-col gap-[10px] z-30">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
            Total Pembayaran
          </span>
          <span className="text-[16px] font-semibold leading-[22px] text-[#0c6b98] tabular-nums">
            {formatRupiah(totalPayoutIdr)}
          </span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleConfirm}
          className="bg-[#0c6b98] hover:bg-[#09557a] disabled:opacity-60 h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <CheckCircle2 className="size-[18px]" />
          <span>{submitting ? 'Memproses...' : 'Konfirmasi Pengiriman'}</span>
        </button>
      </div>
    </div>
  );
}

export default function MitraHarvestFulfillPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#f8fafc]" />}>
      <HarvestFulfillContent />
    </Suspense>
  );
}
