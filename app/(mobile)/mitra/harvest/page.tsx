'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, CheckCircle2, XCircle, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatRupiah, formatDateId } from '@/lib/format';

function MitraHarvestContent() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get('tab') === 'pesanan' || searchParams.get('tab') === 'riwayat'
      ? 'pesanan'
      : 'permintaan';

  const { ponds, allocationOffers, respondToAllocation } = useMitraStore();
  const [activeTab, setActiveTab] = useState<'permintaan' | 'pesanan'>(initialTab);

  const pendingOffers = allocationOffers.filter((o) => o.status === 'Ditawarkan');
  const acceptedOffers = allocationOffers.filter((o) => o.status === 'Diterima');
  const harvestReadyPonds = ponds.filter(
    (p) => p.harvest.readinessStatus === 'Siap Panen'
  );
  const readySupplyKg = harvestReadyPonds.reduce(
    (acc, p) => acc + p.harvest.estimatedBiomassKg,
    0
  );

  const handleRespond = async (offerId: string, accept: boolean, buyerName: string) => {
    try {
      await respondToAllocation(offerId, accept);
      if (accept) {
        toast.success(`Kontrak panen ${offerId} (${buyerName}) diterima!`);
        setActiveTab('pesanan');
      } else {
        toast.info(`Penawaran ${offerId} ditolak.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memproses penawaran.');
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header (Figma 437:3215) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 pt-3.5 pb-3.5 flex flex-col gap-3 sticky top-0 z-30">
        <div className="grid grid-cols-12 items-center">
          <div className="col-span-2">
            <Link
              href="/mitra/dashboard"
              aria-label="Kembali ke Beranda"
              className="size-9 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
            >
              <ChevronLeft className="size-5" />
            </Link>
          </div>
          <h1 className="col-span-8 text-center text-[16px] font-semibold text-[#0f172a]">
            Pasar &amp; Penjualan
          </h1>
          <div className="col-span-2" />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('permintaan')}
            className={`h-10 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'permintaan'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Permintaan ({pendingOffers.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('pesanan')}
            className={`h-10 rounded-full text-[13px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'pesanan'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Pesanan &amp; Lunas ({acceptedOffers.length})
          </button>
        </div>
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* Section - Ringkasan Penjualan (Figma 437:3231) */}
        <section className="grid grid-cols-3 gap-2">
          <div className="bg-white border border-[#e2e8f0] rounded-xl p-2.5">
            <p className="text-[11px] font-medium text-[#64748b]">Siap Panen</p>
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {harvestReadyPonds.length} Kolam
            </p>
          </div>
          <div className="bg-[#e6f7f4] rounded-xl p-2.5">
            <p className="text-[11px] font-medium text-[#0f172a]">Suplai</p>
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {(readySupplyKg / 1000).toFixed(2).replace('.', ',')} ton
            </p>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-xl p-2.5">
            <p className="text-[11px] font-medium text-[#64748b]">Bulan Ini</p>
            <p className="text-[14px] font-semibold text-[#0f172a]">
              Rp 41,2 jt
            </p>
          </div>
        </section>

        {activeTab === 'permintaan' ? (
          <section className="flex flex-col gap-3">
            {pendingOffers.length === 0 ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 text-center">
                <p className="text-[14px] font-semibold text-[#0f172a]">
                  Belum Ada Permintaan Baru
                </p>
                <p className="text-[12px] text-[#64748b] mt-1">
                  Kontrak B2B yang baru dialokasikan Admin akan muncul di sini.
                </p>
              </div>
            ) : (
              pendingOffers.map((offer) => {
                const pondObj = ponds.find((p) => p.id === offer.pondId);
                return (
                  <article
                    key={offer.id}
                    className="bg-white border border-[#e2e8f0] rounded-2xl p-3 flex flex-col gap-3"
                  >
                    <div className="aspect-video relative rounded-xl overflow-hidden bg-[#ebf5fa]">
                      <Image
                        src={pondObj?.imageUrl || '/images/pond-4.jpg'}
                        alt={offer.pondName}
                        fill
                        className="object-cover"
                        sizes="360px"
                      />
                      <div className="absolute bottom-2.5 left-2.5 bg-[#e6f7f4] border border-[#0d9488] rounded-full px-3 py-0.5 inline-flex items-center gap-1.5">
                        <span className="size-1.5 rounded-full bg-[#0d9488]" />
                        <span className="text-[11px] font-medium text-[#0f172a]">
                          Cocok {offer.aiMatchScorePct}% • {offer.pondName}{' '}
                          {offer.species}
                        </span>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <h2 className="text-[14px] font-semibold text-[#0f172a]">
                          {offer.buyerName} • {offer.allocatedKg} kg
                        </h2>
                        <span className="text-[11px] font-mono font-medium text-[#64748b]">
                          {offer.id}
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#64748b] mt-0.5">
                        Total {formatRupiah(offer.estimatedPayoutIdr)} • Ambil{' '}
                        {formatDateId(offer.targetHarvestDate)}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleRespond(offer.id, true, offer.buyerName)
                        }
                        className="h-10 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <CheckCircle2 className="size-4" />
                        <span>Terima Kontrak</span>
                      </button>

                      <Link
                        href={`/mitra/harvest/fulfill?offerId=${offer.id}`}
                        className="h-10 rounded-full bg-white border border-[#e2e8f0] hover:bg-slate-50 text-[#0f172a] text-[13px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
                      >
                        <span>Atur Suplai</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleRespond(offer.id, false, offer.buyerName)
                      }
                      className="text-[11px] font-medium text-[#64748b] hover:text-[#dc2626] self-center inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="size-3.5" />
                      <span>Tolak Penawaran</span>
                    </button>
                  </article>
                );
              })
            )}
          </section>
        ) : (
          <section className="flex flex-col gap-3">
            {acceptedOffers.length === 0 ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 text-center">
                <p className="text-[14px] font-semibold text-[#0f172a]">
                  Belum Ada Kontrak Diterima
                </p>
              </div>
            ) : (
              acceptedOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-semibold text-[#0f172a]">
                      {offer.buyerName}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e6f7f4] text-[#0d9488] text-[11px] font-semibold">
                      Diterima
                    </span>
                  </div>
                  <p className="text-[12px] text-[#64748b]">
                    {offer.pondName} • {offer.allocatedKg} kg {offer.species} •{' '}
                    <span className="font-semibold text-[#0f172a]">
                      {formatRupiah(offer.estimatedPayoutIdr)}
                    </span>
                  </p>
                  <p className="text-[11px] font-mono text-[#0c6b98]">
                    Kontrak {offer.id} • Order {offer.orderId}
                  </p>
                </div>
              ))
            )}
          </section>
        )}
      </div>
    </div>
  );
}

export default function MitraHarvestPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm">Memuat...</div>}>
      <MitraHarvestContent />
    </Suspense>
  );
}
