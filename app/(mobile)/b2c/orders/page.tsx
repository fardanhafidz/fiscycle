'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  MapPin,
  Package,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { formatDateId, formatRupiah } from '@/lib/format';
import type { FishOrder } from '@/lib/types';

const PRODUCT_IMAGE_MAP: Record<string, string> = {
  Nila: '/images/pond-4.jpg',
  Bandeng: '/images/pond-3.jpg',
  Lele: '/images/pond-6.jpg',
  'Udang Vaname': '/images/pond-5.jpg',
};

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
    (o) =>
      o.buyerChannel === 'b2c' &&
      (!userId || o.buyerUserId === userId)
  );

  const activeOrders = myOrders.filter((o) => o.status !== 'Selesai');
  const completedOrders = myOrders.filter((o) => o.status === 'Selesai');
  const shownOrders = tab === 'Berlangsung' ? activeOrders : completedOrders;

  const handleReorder = (order: FishOrder) => {
    const matched =
      retailCatalog.find((p) => p.species === order.species) ?? retailCatalog[0];
    if (!matched) return;
    addToB2CCart(matched, Math.max(1, order.quantityKg));
    toast.success(`${matched.name} ditambahkan ke keranjang`);
    router.push('/b2c/checkout');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-28">
      {/* Top Header Bar (Figma 437:5066) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-5 pt-4 pb-3.5">
        <h1 className="text-[28px] font-bold text-[#0f172a] leading-tight">
          Pesanan
        </h1>
      </header>

      <div className="px-5 pt-4 space-y-4">
        {/* Order Tabs (Figma 437:5069) */}
        <div className="bg-white border border-[#e8eef3] rounded-[14px] p-1 flex gap-1">
          <button
            type="button"
            onClick={() => setTab('Berlangsung')}
            className={`flex-1 py-2.5 rounded-xl text-[14px] font-semibold transition ${
              tab === 'Berlangsung'
                ? 'bg-[#00629b] text-white'
                : 'text-[#64748b] hover:text-[#0f172a]'
            }`}
          >
            Berlangsung ({activeOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('Selesai')}
            className={`flex-1 py-2.5 rounded-xl text-[14px] font-semibold transition ${
              tab === 'Selesai'
                ? 'bg-[#00629b] text-white'
                : 'text-[#64748b] hover:text-[#0f172a]'
            }`}
          >
            Selesai ({completedOrders.length})
          </button>
        </div>

        {/* Active or Completed Orders */}
        {shownOrders.length === 0 ? (
          <div className="bg-white border border-[#e8eef3] rounded-2xl p-7 text-center space-y-2.5">
            <Package className="size-8 text-[#94a3b8] mx-auto" />
            <p className="text-[15px] font-bold text-[#0f172a]">
              Belum ada pesanan {tab.toLowerCase()}
            </p>
            <p className="text-[12.5px] text-[#64748b]">
              Jelajahi ikan panen pagi ini dari tambak mitra terdekat untuk memulai.
            </p>
            <Link
              href="/b2c/marketplace"
              className="inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#00629b] text-white text-[13px] font-semibold"
            >
              Belanja Ikan Segar
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {shownOrders.map((order) => {
              const imgUrl =
                PRODUCT_IMAGE_MAP[order.species] ?? '/images/pond-4.jpg';
              const isDelivering =
                order.status === 'Dalam Pengiriman' ||
                order.status === 'Dialokasikan';
              const isDone = order.status === 'Selesai';
              const isTrackingOpen = trackingOrderId === order.id;

              return (
                <div
                  key={order.id}
                  className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3.5 shadow-xs"
                >
                  <div className="flex items-baseline justify-between">
                    <p className="text-[17px] font-bold text-[#00629b]">
                      {order.status === 'Dialokasikan'
                        ? 'Sedang Disiapkan'
                        : order.status}
                    </p>
                    <p className="text-[12.5px] font-semibold text-[#0f172a]">
                      {isDone
                        ? formatDateId(order.deliveryDate)
                        : 'Tiba ~10:30 WIB'}
                    </p>
                  </div>

                  {/* 3-Step Progress Bar (Figma 437:5078) */}
                  <div className="space-y-2">
                    <div className="flex gap-1.5">
                      <div className="h-1.5 flex-1 rounded-full bg-[#0d9488]" />
                      <div
                        className={`h-1.5 flex-1 rounded-full ${
                          isDelivering || isDone
                            ? 'bg-[#00629b]'
                            : 'bg-[#cbd5e1]'
                        }`}
                      />
                      <div
                        className={`h-1.5 flex-1 rounded-full ${
                          isDone ? 'bg-[#0d9488]' : 'bg-[#cbd5e1]'
                        }`}
                      />
                    </div>
                    <div className="flex justify-between text-[12px]">
                      <span className="font-semibold text-[#0d9488]">
                        Dipanen
                      </span>
                      <span
                        className={`font-bold ${
                          isDelivering || isDone
                            ? 'text-[#00629b]'
                            : 'text-[#64748b]'
                        }`}
                      >
                        Dikirim
                      </span>
                      <span
                        className={`font-medium ${
                          isDone ? 'text-[#0d9488]' : 'text-[#64748b]'
                        }`}
                      >
                        Tiba
                      </span>
                    </div>
                  </div>

                  {/* Item Details Card */}
                  <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl p-2.5 flex items-center gap-3">
                    <div className="relative size-14 rounded-xl overflow-hidden shrink-0">
                      <Image
                        src={imgUrl}
                        alt={order.species}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14.5px] font-bold text-[#0f172a] truncate">
                        Ikan {order.species} Segar
                      </p>
                      <p className="text-[12.5px] text-[#64748b] truncate">
                        {order.quantityKg} kg · {order.fulfilmentType}
                      </p>
                      <p className="text-[13.5px] font-bold text-[#00629b] mt-0.5">
                        {formatRupiah(order.totalIdr)}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  {!isDone ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setTrackingOrderId(isTrackingOpen ? null : order.id)
                        }
                        className="w-full h-11 rounded-xl bg-[#00629b] hover:bg-[#005282] text-white text-[14px] font-semibold flex items-center justify-center gap-2 transition"
                      >
                        <Truck className="size-4" />
                        <span>
                          {isTrackingOpen ? 'Tutup Lacak Kurir' : 'Lacak Kurir'}
                        </span>
                      </button>

                      {isTrackingOpen && (
                        <div className="rounded-xl bg-[#f0f9ff] border border-[#bae6fd] p-3 space-y-2 text-[12px]">
                          <div className="flex items-center gap-2 font-bold text-[#00629b]">
                            <MapPin className="size-4" />
                            <span>Kurir Rantai Dingin Fiscycle (#KRR-08)</span>
                          </div>
                          <p className="text-[#334155]">
                            Boks pendingin suhu 2,4°C dalam perjalanan menuju{' '}
                            <strong>{order.deliveryAddress}</strong>.
                          </p>
                          <p className="text-[11px] font-semibold text-[#0d9488] flex items-center gap-1">
                            <CheckCircle2 className="size-3.5" />
                            Siap jemput sampah dapur saat tiba di rumah
                          </p>
                        </div>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleReorder(order)}
                      className="w-full h-10 rounded-xl border border-[#00629b] text-[#00629b] hover:bg-[#f0f9ff] text-[13px] font-semibold transition"
                    >
                      Pesan Lagi
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pesanan Sebelumnya Section (when viewing active tab) */}
        {tab === 'Berlangsung' && completedOrders.length > 0 && (
          <section className="space-y-2.5 pt-2">
            <h2 className="text-[18px] font-bold text-[#0f172a]">
              Pesanan Sebelumnya
            </h2>
            {completedOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#e8eef3] rounded-[14px] p-3 flex items-center gap-3"
              >
                <div className="relative size-14 rounded-[14px] overflow-hidden shrink-0">
                  <Image
                    src={PRODUCT_IMAGE_MAP[order.species] ?? '/images/pond-4.jpg'}
                    alt={order.species}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14.5px] font-semibold text-[#0f172a] truncate">
                    Ikan {order.species} Segar
                  </p>
                  <p className="text-[12.5px] text-[#64748b]">
                    {formatDateId(order.deliveryDate)} · {order.quantityKg} kg ·{' '}
                    {formatRupiah(order.totalIdr)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleReorder(order)}
                  className="text-[13px] font-semibold text-[#00629b] shrink-0"
                >
                  Pesan Lagi
                </button>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
