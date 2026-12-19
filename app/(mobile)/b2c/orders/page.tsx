'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Navigation, Package } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { getB2CProductImage } from '@/lib/b2cImages';
import { formatDateId, formatRupiah } from '@/lib/format';
import type { FishOrder } from '@/lib/types';

function mapOrderStatusTitle(status: FishOrder['status']): string {
  switch (status) {
    case 'Dalam Pengiriman':
      return 'Sedang Dikirim';
    case 'Dialokasikan':
      return 'Sedang Disiapkan';
    case 'Menunggu Panen':
      return 'Menunggu Panen';
    case 'Menunggu Alokasi':
      return 'Menunggu Alokasi';
    case 'Selesai':
      return 'Selesai';
  }
}

export default function B2COrdersPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const orders = useB2BCartStore((s) => s.orders);
  const retailCatalog = useB2BCartStore((s) => s.retailCatalog);
  const addToB2CCart = useB2BCartStore((s) => s.addToB2CCart);

  const [tab, setTab] = useState<'Berlangsung' | 'Selesai'>('Berlangsung');
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);

  const userId = currentUser?.id ?? '';
  const myOrders = orders.filter(
    (o) => o.buyerChannel === 'b2c' && (!userId || o.buyerUserId === userId)
  );

  const activeOrders = myOrders.filter((o) => o.status !== 'Selesai');
  const completedOrders = myOrders.filter((o) => o.status === 'Selesai');
  const shownOrders = tab === 'Berlangsung' ? activeOrders : completedOrders;

  const handleReorder = (order: FishOrder) => {
    const matched =
      retailCatalog.find((p) => p.species === order.species) ?? retailCatalog[0];
    if (!matched) {
      toast.error('Produk sedang tidak tersedia di katalog.');
      return;
    }
    addToB2CCart(matched, Math.max(1, order.quantityKg));
    toast.success(`${matched.name} ditambahkan ke keranjang`);
    router.push('/b2c/checkout');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-[24px]">
      {/* Top Header Bar (Figma 437:5066) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-[20px] pt-[14px] pb-[14px]">
        <h1 className="text-[28px] font-bold leading-[34px] text-[#0f172a]">
          Pesanan
        </h1>
      </header>

      <div className="px-[20px] pt-[16px] flex flex-col gap-[16px]">
        {/* Order Tabs (Figma 437:5069) */}
        <div className="bg-white border border-[#e8eef3] rounded-[14px] p-[4px] flex gap-[4px]">
          <button
            type="button"
            onClick={() => setTab('Berlangsung')}
            className={`flex-1 py-[10px] rounded-[12px] text-[14px] leading-[20px] cursor-pointer transition-colors ${
              tab === 'Berlangsung'
                ? 'bg-[#00629b] text-white font-semibold'
                : 'text-[#64748b] font-medium'
            }`}
          >
            Berlangsung
          </button>
          <button
            type="button"
            onClick={() => setTab('Selesai')}
            className={`flex-1 py-[10px] rounded-[12px] text-[14px] leading-[20px] cursor-pointer transition-colors ${
              tab === 'Selesai'
                ? 'bg-[#00629b] text-white font-semibold'
                : 'text-[#64748b] font-medium'
            }`}
          >
            Selesai
          </button>
        </div>

        {/* Main Order List */}
        {shownOrders.length === 0 ? (
          <div className="bg-white border border-[#e8eef3] rounded-[16px] p-7 text-center flex flex-col items-center gap-2.5">
            <Package className="size-8 text-[#94a3b8]" />
            <p className="text-[15px] font-bold text-[#0f172a]">
              Belum ada pesanan {tab.toLowerCase()}
            </p>
            <p className="text-[13px] text-[#64748b]">
              Pesan ikan segar dari tambak mitra terdekat untuk melacak status pengiriman di sini.
            </p>
            <Link
              href="/b2c/marketplace"
              className="mt-1 px-4 py-2 rounded-[12px] bg-[#00629b] text-white text-[13px] font-semibold"
            >
              Lihat Tambak
            </Link>
          </div>
        ) : tab === 'Berlangsung' ? (
          <div className="flex flex-col gap-[12px]">
            {shownOrders.map((order) => {
              const imgUrl = getB2CProductImage(order.species);
              const isDelivering = order.status === 'Dalam Pengiriman';
              const isPrepared = order.status === 'Dialokasikan' || isDelivering;
              const isTrackingOpen = trackingOrderId === order.id;

              return (
                <article
                  key={order.id}
                  className="bg-white border border-[#e8eef3] rounded-[16px] p-[16px] flex flex-col gap-[14px]"
                >
                  {/* Status Header (Figma 437:5075) */}
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-[18px] font-bold leading-[24px] text-[#00629b]">
                      {mapOrderStatusTitle(order.status)}
                    </h2>
                    <span className="text-[13px] font-semibold leading-[18px] text-[#0f172a] whitespace-nowrap">
                      {formatDateId(order.deliveryDate)}
                    </span>
                  </div>

                  {/* 3-Step Horizontal Progress Bars (Figma 437:5078) */}
                  <div className="flex flex-col gap-[8px]">
                    <div className="flex gap-[6px]">
                      <div className="flex-1 h-[6px] rounded-full bg-[#0d9488]" />
                      <div
                        className={`flex-1 h-[6px] rounded-full ${
                          isPrepared ? 'bg-[#00629b]' : 'bg-[#cbd5e1]'
                        }`}
                      />
                      <div className="flex-1 h-[6px] rounded-full bg-[#cbd5e1]" />
                    </div>
                    <div className="grid grid-cols-3 text-[12px] leading-[16px]">
                      <span className="font-semibold text-[#0d9488]">
                        Dipanen
                      </span>
                      <span
                        className={`text-center ${
                          isPrepared
                            ? 'font-bold text-[#00629b]'
                            : 'font-medium text-[#64748b]'
                        }`}
                      >
                        Dikirim
                      </span>
                      <span className="font-medium text-[#64748b] text-right">
                        Tiba
                      </span>
                    </div>
                  </div>

                  {/* Order Item (Figma 437:5087) */}
                  <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-[12px] p-[10px] flex items-center gap-[14px]">
                    <div className="size-[58px] rounded-[14px] overflow-hidden shrink-0 bg-[#ebf5fa]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgUrl}
                        alt={order.species}
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col gap-[3px]">
                      <p className="text-[15px] font-bold leading-[20px] text-[#0f172a] truncate">
                        Ikan {order.species} Segar
                      </p>
                      <p className="text-[13px] font-medium leading-[18px] text-[#64748b] truncate">
                        {order.quantityKg} kg · {order.fulfilmentType}
                      </p>
                      <p className="text-[14px] font-bold leading-[18px] text-[#00629b] tabular-nums">
                        {formatRupiah(order.totalIdr)}
                      </p>
                    </div>
                  </div>

                  {/* Button / Lacak Kurir (Figma 437:5093) */}
                  <button
                    type="button"
                    onClick={() =>
                      setTrackingOrderId(isTrackingOpen ? null : order.id)
                    }
                    className="w-full h-[46px] rounded-[12px] bg-[#00629b] hover:bg-[#005282] text-white text-[14px] font-semibold leading-[20px] flex items-center justify-center gap-[8px] cursor-pointer transition-colors"
                  >
                    <Navigation className="size-[16px]" />
                    <span>
                      {isTrackingOpen ? 'Tutup Detail Pengiriman' : 'Lacak Kurir'}
                    </span>
                  </button>

                  {isTrackingOpen && (
                    <div className="rounded-[12px] bg-[#eff6ff] border border-[#bfdbfe] p-3 flex flex-col gap-1.5 text-[12px]">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#00629b]">
                          ID Pesanan
                        </span>
                        <span className="font-mono font-bold text-[#0f172a]">
                          {order.id}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#475569]">Metode</span>
                        <span className="font-medium text-[#0f172a]">
                          {order.fulfilmentType}
                        </span>
                      </div>
                      <div className="flex items-start justify-between gap-3">
                        <span className="text-[#475569] shrink-0">Tujuan</span>
                        <span className="font-medium text-[#0f172a] text-right">
                          {order.deliveryAddress}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#475569]">Jadwal</span>
                        <span className="font-medium text-[#0f172a]">
                          {formatDateId(order.deliveryDate)}
                        </span>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-[10px]">
            {completedOrders.map((order) => (
              <article
                key={order.id}
                className="bg-white border border-[#e8eef3] rounded-[14px] p-[12px] flex items-center gap-[12px]"
              >
                <div className="size-[56px] rounded-[14px] overflow-hidden shrink-0 bg-[#ebf5fa]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getB2CProductImage(order.species)}
                    alt={order.species}
                    className="size-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-[3px]">
                  <p className="text-[15px] font-semibold leading-[20px] text-[#0f172a] truncate">
                    Ikan {order.species} Segar
                  </p>
                  <p className="text-[13px] font-medium leading-[18px] text-[#64748b] truncate">
                    {formatDateId(order.deliveryDate)} · {order.quantityKg} kg ·{' '}
                    {formatRupiah(order.totalIdr)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleReorder(order)}
                  className="text-[13px] font-semibold leading-[18px] text-[#00629b] shrink-0 cursor-pointer"
                >
                  Pesan Lagi
                </button>
              </article>
            ))}
          </div>
        )}

        {/* Pesanan Sebelumnya Section on Berlangsung tab (Figma 437:5097) */}
        {tab === 'Berlangsung' && completedOrders.length > 0 && (
          <section className="flex flex-col gap-[10px]">
            <h2 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
              Pesanan Sebelumnya
            </h2>
            {completedOrders.map((order) => (
              <article
                key={order.id}
                className="bg-white border border-[#e8eef3] rounded-[14px] p-[12px] flex items-center gap-[12px]"
              >
                <div className="size-[56px] rounded-[14px] overflow-hidden shrink-0 bg-[#ebf5fa]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getB2CProductImage(order.species)}
                    alt={order.species}
                    className="size-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-[3px]">
                  <p className="text-[15px] font-semibold leading-[20px] text-[#0f172a] truncate">
                    Ikan {order.species} Segar
                  </p>
                  <p className="text-[13px] font-medium leading-[18px] text-[#64748b] truncate">
                    {formatDateId(order.deliveryDate)} · {order.quantityKg} kg ·{' '}
                    {formatRupiah(order.totalIdr)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleReorder(order)}
                  className="text-[13px] font-semibold leading-[18px] text-[#00629b] shrink-0 cursor-pointer"
                >
                  Pesan Lagi
                </button>
              </article>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
