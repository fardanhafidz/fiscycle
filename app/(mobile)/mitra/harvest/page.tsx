'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, CheckCircle2, ShoppingBag, Store } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatDateId, formatRupiah, formatWeightKg } from '@/lib/format';

type MarketTab = 'permintaan' | 'pesanan';

export default function MitraHarvestPage() {
  const ponds = useMitraStore((s) => s.ponds);
  const allocationOffers = useMitraStore((s) => s.allocationOffers);
  const respondToAllocation = useMitraStore((s) => s.respondToAllocation);

  const [activeTab, setActiveTab] = useState<MarketTab>('permintaan');

  const readyPondsCount = useMemo(
    () => ponds.filter((p) => p.harvest.readinessStatus === 'Siap Panen').length,
    [ponds]
  );

  const totalReadyTon = useMemo(() => {
    const kg = ponds
      .filter((p) => p.harvest.readinessStatus !== 'Belum Siap')
      .reduce((acc, p) => acc + p.harvest.estimatedBiomassKg, 0);
    const val = (kg > 0 ? kg : 480) / 1000;
    return `${val.toFixed(2).replace('.', ',')} ton`;
  }, [ponds]);

  const pendingOffers = useMemo(
    () => allocationOffers.filter((o) => o.status === 'Ditawarkan'),
    [allocationOffers]
  );

  const historyOffers = useMemo(
    () => allocationOffers.filter((o) => o.status !== 'Ditawarkan'),
    [allocationOffers]
  );

  const featuredOffer = pendingOffers[0] ?? allocationOffers[0] ?? null;
  const secondaryOffers = pendingOffers.slice(1);

  const handleQuickOffer = async (offerId: string, buyerName: string) => {
    try {
      await respondToAllocation(offerId, true);
      toast.success(`Penawaran dikirim ke ${buyerName}`, {
        description: 'Pesanan masuk ke tab Pesanan & Lunas.',
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menerima penawaran'
      );
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen pb-8">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 pt-[14px] pb-[13px] flex flex-col gap-3 sticky top-0 z-20">
        <div className="grid grid-cols-12 items-center">
          <div className="col-span-2">
            <Link
              href="/mitra/dashboard"
              aria-label="Kembali ke Beranda"
              className="size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
            >
              <ChevronLeft className="size-5" />
            </Link>
          </div>
          <h1 className="col-span-8 text-center text-[16px] font-semibold leading-[22px] text-[#0f172a]">
            Pasar &amp; Penjualan
          </h1>
          <div className="col-span-2" />
        </div>

        {/* Tablist - Kategori pasar */}
        <div className="grid grid-cols-2 gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'permintaan'}
            onClick={() => setActiveTab('permintaan')}
            className={`h-[40px] rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'permintaan'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Permintaan ({pendingOffers.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'pesanan'}
            onClick={() => setActiveTab('pesanan')}
            className={`h-[40px] rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
              activeTab === 'pesanan'
                ? 'bg-[#0c6b98] text-white'
                : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
            }`}
          >
            Pesanan &amp; Lunas
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Section - Ringkasan Penjualan */}
        <section className="grid grid-cols-3 gap-2">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[11px]">
            <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
              Siap Panen
            </p>
            <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] tabular-nums">
              {readyPondsCount || 1} Kolam
            </p>
          </div>

          <div className="bg-[#e6f7f4] rounded-[12px] pt-[10px] pb-[12px] px-[10px]">
            <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
              Suplai
            </p>
            <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] tabular-nums">
              {totalReadyTon}
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[11px]">
            <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
              Bulan Ini
            </p>
            <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] tabular-nums">
              Rp 41,2 jt
            </p>
          </div>
        </section>

        {activeTab === 'permintaan' ? (
          <div className="flex flex-col gap-4">
            {/* Article - Featured Buyer Card */}
            {featuredOffer ? (
              <article className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-3">
                <div className="aspect-video bg-[#ebf5fa] rounded-[12px] relative overflow-hidden">
                  <img
                    src="/images/pond-4.jpg"
                    alt={`${featuredOffer.species} segar`}
                    className="size-full object-cover"
                  />
                  <span className="absolute left-[10px] bottom-[10px] bg-[#e6f7f4] border border-[#0d9488] rounded-full px-[11px] py-[3px] inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0f172a]">
                    <span className="size-[6px] rounded-full bg-[#0d9488]" />
                    <span>
                      Cocok • {featuredOffer.pondName} {featuredOffer.species}
                    </span>
                  </span>
                </div>

                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                      {featuredOffer.buyerName} • {formatWeightKg(featuredOffer.allocatedKg)}
                    </h2>
                    <span className="text-[11px] font-medium text-[#64748b] shrink-0">
                      2,4 km
                    </span>
                  </div>
                  <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                    {formatRupiah(
                      Math.round(
                        featuredOffer.estimatedPayoutIdr /
                          Math.max(1, featuredOffer.allocatedKg)
                      )
                    )}
                    /kg • Ambil {formatDateId(featuredOffer.targetHarvestDate)}
                  </p>
                </div>

                <Link
                  href={`/mitra/harvest/fulfill?offerId=${featuredOffer.id}`}
                  className="bg-[#0c6b98] hover:bg-[#09557a] h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <CheckCircle2 className="size-[18px]" />
                  <span>Penuhi Supply</span>
                </Link>
              </article>
            ) : (
              <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-5 text-center text-[13px] text-[#64748b]">
                Belum ada permintaan buyer baru saat ini.
              </div>
            )}

            {/* Secondary Buyer Rows */}
            {secondaryOffers.map((offer) => {
              const pricePerKg = Math.round(
                offer.estimatedPayoutIdr / Math.max(1, offer.allocatedKg)
              );
              return (
                <article
                  key={offer.id}
                  className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-[36px] rounded-full bg-[#ebf5fa] text-[#0c6b98] flex items-center justify-center shrink-0">
                      <Store className="size-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                        {offer.buyerName} • {offer.allocatedKg} kg {offer.species}
                      </p>
                      <p className="text-[11px] font-medium leading-[16px] text-[#64748b] truncate">
                        {formatRupiah(pricePerKg)}/kg • {formatDateId(offer.targetHarvestDate)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleQuickOffer(offer.id, offer.buyerName)}
                    className="bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] h-[36px] px-[15px] rounded-full text-[11px] font-medium text-[#0f172a] shrink-0 cursor-pointer transition-colors"
                  >
                    Tawarkan
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
            {historyOffers.length > 0 ? (
              historyOffers.map((offer) => (
                <div
                  key={offer.id}
                  className="p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-[36px] rounded-full bg-[#e6f7f4] text-[#0d9488] flex items-center justify-center shrink-0">
                      <ShoppingBag className="size-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold text-[#0f172a] truncate">
                        {offer.buyerName} • {offer.allocatedKg} kg {offer.species}
                      </p>
                      <p className="text-[11px] font-medium text-[#64748b]">
                        {formatRupiah(offer.estimatedPayoutIdr)} • {formatDateId(offer.targetHarvestDate)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                      offer.status === 'Diterima'
                        ? 'bg-[#e6f7f4] text-[#0d9488]'
                        : 'bg-[#fee2e2] text-[#dc2626]'
                    }`}
                  >
                    {offer.status}
                  </span>
                </div>
              ))
            ) : (
              <div className="p-5 text-center text-[13px] text-[#64748b]">
                Belum ada riwayat pesanan selesai.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
