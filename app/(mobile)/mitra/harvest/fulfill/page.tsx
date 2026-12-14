'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  CheckCircle2,
  Minus,
  Plus,
  Calendar,
  Waves,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatRupiah, formatDateId } from '@/lib/format';

function FulfillSupplyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const offerId = searchParams.get('offerId');

  const { ponds, allocationOffers, respondToAllocation } = useMitraStore();
  const activeOffer =
    allocationOffers.find((o) => o.id === offerId) ||
    allocationOffers.find((o) => o.status === 'Ditawarkan') ||
    allocationOffers[0];

  const sourcePond =
    ponds.find((p) => p.id === activeOffer?.pondId) ||
    ponds.find((p) => p.harvest.readinessStatus === 'Siap Panen') ||
    ponds[0];

  const [volumeKg, setVolumeKg] = useState<number>(
    activeOffer?.allocatedKg || 100
  );
  const [submitting, setSubmitting] = useState(false);

  const pricePerKg = activeOffer
    ? Math.round(activeOffer.estimatedPayoutIdr / (activeOffer.allocatedKg || 1))
    : 32000;
  const totalPayout = volumeKg * pricePerKg;
  const maxPondStock = Math.max(
    volumeKg,
    sourcePond?.harvest.estimatedBiomassKg || 0
  );

  const handleConfirm = async () => {
    if (submitting) return;
    if (!activeOffer) {
      toast.error('Tidak ada penawaran alokasi aktif.');
      return;
    }
    setSubmitting(true);
    try {
      await respondToAllocation(activeOffer.id, true);
      toast.success(`Konfirmasi suplai ${volumeKg} kg berhasil dikirim!`, {
        description: `Estimasi nilai panen ${formatRupiah(totalPayout)} tercatat aktif.`,
      });
      router.push('/mitra/harvest?tab=pesanan');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengirim konfirmasi suplai.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a] pb-28">
      {/* Header (Figma 437:3381) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 py-3.5 grid grid-cols-12 items-center sticky top-0 z-30">
        <div className="col-span-2">
          <Link
            href="/mitra/harvest"
            aria-label="Kembali ke Pasar dan Penjualan"
            className="size-9 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold text-[#0f172a]">
          Penuhi Supply Buyer
        </h1>
        <div className="col-span-2" />
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* Section - Detail Permintaan Buyer (Figma 437:3389) */}
        <section className="bg-[#e6f7f4] rounded-2xl p-4 flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#0f172a]">
              {activeOffer?.buyerName || 'Belum ada permintaan'}
            </span>
            <span className="bg-white px-2.5 py-0.5 rounded-full text-[11px] font-medium text-[#0f172a]">
              {activeOffer?.id || '-'}
            </span>
          </div>
          <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
            {volumeKg} kg {activeOffer?.species || 'Nila'}
          </p>
          <p className="text-[11px] font-medium text-[#0f172a]">
            Harga sepakat {formatRupiah(pricePerKg)}/kg • Kirim{' '}
            {activeOffer
              ? formatDateId(activeOffer.targetHarvestDate)
              : 'Menunggu jadwal'}
          </p>
        </section>

        {/* Section - Sumber Panen Kolam (Figma 437:3399) */}
        <section className="flex flex-col gap-2">
          <h2 className="text-[14px] font-semibold text-[#0f172a]">
            Sumber Panen Kolam
          </h2>
          <div className="bg-white border border-[#0d9488] rounded-xl p-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-full bg-[#e6f7f4] flex items-center justify-center text-[#0d9488]">
                <Waves className="size-4" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#0f172a]">
                  {sourcePond?.name || 'Kolam 4'} • {sourcePond?.species || 'Nila'}
                </p>
                <p className="text-[11px] font-medium text-[#64748b]">
                  Est. siap panen {maxPondStock} kg • Bobot{' '}
                  {sourcePond?.harvest.avgWeightG || 340} g
                </p>
              </div>
            </div>
            <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
          </div>
        </section>

        {/* Section - Jumlah Suplai (Figma 437:3414) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-[#0f172a]">
              Volume Panen Dikirim
            </span>
            <span className="text-[11px] font-medium text-[#64748b]">
              Sisa stok {Math.max(0, maxPondStock - volumeKg)} kg
            </span>
          </div>

          <div className="bg-[#f1f5f9] h-12 rounded-full px-1.5 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setVolumeKg((v) => Math.max(50, v - 25))}
              className="size-9 rounded-full bg-white flex items-center justify-center text-[#0f172a] hover:bg-slate-50 cursor-pointer"
              aria-label="Kurangi volume"
            >
              <Minus className="size-4" />
            </button>
            <span className="text-[20px] font-bold text-[#0f172a]">
              {volumeKg} kg
            </span>
            <button
              type="button"
              onClick={() =>
                setVolumeKg((v) => Math.min(maxPondStock, v + 25))
              }
              className="size-9 rounded-full bg-[#0d9488] flex items-center justify-center text-white hover:bg-[#0b7e73] cursor-pointer"
              aria-label="Tambah volume"
            >
              <Plus className="size-4" />
            </button>
          </div>
        </section>

        {/* Section - Jadwal Pengambilan (Figma 437:3429) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Calendar className="size-5 text-[#0c6b98]" />
            <div>
              <p className="text-[14px] font-semibold text-[#0f172a]">
                Ambil di Tambak •{' '}
                {activeOffer
                  ? formatDateId(activeOffer.targetHarvestDate)
                  : 'Menunggu jadwal'}
              </p>
              <p className="text-[11px] font-medium text-[#64748b]">
                07:00 WIB • Armada Rantai Dingin Fiscycle
              </p>
            </div>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-[#ebf5fa] text-[#0c6b98] text-[11px] font-medium">
            Siap
          </span>
        </section>
      </div>

      {/* Floating Bottom Summary & Confirm (Figma 437:3440) */}
      <div className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e2e8f0] px-4 py-3 z-40 flex flex-col gap-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-[#64748b]">
            Estimasi Pendapatan
          </span>
          <span className="text-[16px] font-bold text-[#0f172a]">
            {formatRupiah(totalPayout)}
          </span>
        </div>
        <button
          type="button"
          onClick={handleConfirm}
          className="h-11 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <CheckCircle2 className="size-4" />
          <span>Konfirmasi Penuhi Suplai</span>
        </button>
      </div>
    </div>
  );
}

export default function MitraFulfillSupplyPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm">Memuat...</div>}>
      <FulfillSupplyContent />
    </Suspense>
  );
}
