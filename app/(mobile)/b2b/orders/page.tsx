'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  CheckCircle2,
  Coins,
  FileCheck2,
  MapPin,
  MessageSquare,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatDateId, formatPoints, formatRupiah } from '@/lib/format';
import type { OrderStatus } from '@/lib/types';

type OrderFilterTab =
  | 'Semua'
  | 'Dalam Pengiriman'
  | 'Menunggu Panen'
  | 'Menunggu Alokasi'
  | 'Selesai';

export default function B2BOrdersPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const orders = useB2BCartStore((s) => s.orders);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);

  const [activeTab, setActiveTab] = useState<OrderFilterTab>('Semua');
  const [expandedPassportId, setExpandedPassportId] = useState<string | null>(
    null
  );

  const resolvedUserId = currentUser?.id ?? '';
  const wallet = resolvedUserId ? getWalletByUserId(resolvedUserId) : undefined;

  const b2bOrders = orders.filter(
    (o) =>
      o.buyerChannel === 'b2b' &&
      (!resolvedUserId || o.buyerUserId === resolvedUserId)
  );
  const filteredOrders =
    activeTab === 'Semua'
      ? b2bOrders
      : b2bOrders.filter((o) => o.status === activeTab);

  const countByStatus = (st: OrderStatus) =>
    b2bOrders.filter((o) => o.status === st).length;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-24">
      {/* Header (Figma 437:5498) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-4 py-3.5 flex items-center justify-between">
        <div>
          <h1 className="text-[19px] font-bold text-[#0f172a] leading-tight">
            Pesanan &amp; Lacak
          </h1>
          <p className="text-[11px] font-medium text-[#64748b]">
            Ketertelusuran &amp; SLA
          </p>
        </div>

        <Link
          href="/b2b/wallet"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] border border-[#99f6e4] px-3 py-1.5 text-[11.5px] font-semibold text-[#0d9488]"
        >
          <Coins className="size-3.5" />
          <span>{formatPoints(wallet?.balancePoints ?? 0)}</span>
        </Link>
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* Status Filter Pills (Figma 437:5510) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {(
            [
              { key: 'Semua', label: `Semua (${b2bOrders.length})` },
              {
                key: 'Dalam Pengiriman',
                label: `Dikirim (${countByStatus('Dalam Pengiriman')})`,
              },
              {
                key: 'Menunggu Panen',
                label: `Panen (${countByStatus('Menunggu Panen')})`,
              },
              {
                key: 'Menunggu Alokasi',
                label: `Alokasi (${countByStatus('Menunggu Alokasi')})`,
              },
              {
                key: 'Selesai',
                label: `Selesai (${countByStatus('Selesai')})`,
              },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`h-8 px-3 rounded-full text-[11px] font-medium shrink-0 border transition ${
                activeTab === t.key
                  ? 'bg-[#00629b] text-white border-[#00629b]'
                  : 'bg-white text-[#0f172a] border-[#e8eef3]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Order Cards */}
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isPassportOpen =
              expandedPassportId === order.id ||
              order.id === filteredOrders[0]?.id;

            return (
              <div
                key={order.id}
                className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[14px] font-semibold text-[#0f172a]">
                      #{order.id} • {order.quantityKg} kg {order.species}
                    </p>
                    <p className="text-[11px] font-medium text-[#64748b]">
                      {order.buyerName} · {formatDateId(order.deliveryDate)} · Armada Pendingin 4°C
                    </p>
                  </div>
                  <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[11px] font-medium text-[#00629b] shrink-0">
                    {order.status}
                  </span>
                </div>

                {/* Route Strip */}
                <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl p-3 flex items-center justify-between text-[11px] text-[#475569]">
                  <span className="flex items-center gap-1 font-semibold text-[#0f172a]">
                    <MapPin className="size-3.5 text-[#0d9488]" />
                    Tambak Mitra Fiscycle
                  </span>
                  <span className="h-px flex-1 mx-2 border-b border-dashed border-[#94a3b8]" />
                  <Truck className="size-4 text-[#00629b]" />
                  <span className="h-px flex-1 mx-2 border-b border-dashed border-[#94a3b8]" />
                  <span className="font-semibold text-[#00629b] truncate max-w-[110px]">
                    {order.buyerName}
                  </span>
                </div>

                {/* Financials Summary */}
                <div className="flex items-center justify-between text-[12px] px-1">
                  <span className="text-[#64748b]">
                    Tagihan Bersih
                    {order.discountIdr > 0
                      ? ` (Hemat ${formatRupiah(order.discountIdr)})`
                      : ''}
                  </span>
                  <span className="font-bold text-[#0f172a]">
                    {formatRupiah(order.totalIdr)}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPassportId(
                        expandedPassportId === order.id ? null : order.id
                      )
                    }
                    className="flex-1 h-9 rounded-xl bg-[#f8fafc] border border-[#e8eef3] text-[11.5px] font-medium text-[#0f172a] flex items-center justify-center gap-1.5"
                  >
                    <FileCheck2 className="size-3.5 text-[#00629b]" />
                    <span>Paspor Batch</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      toast.info(
                        `Pesan diteruskan ke koordinator logistik untuk ${order.id}`
                      )
                    }
                    className="flex-1 h-9 rounded-xl bg-[#00629b] text-white text-[11.5px] font-medium flex items-center justify-center gap-1.5"
                  >
                    <MessageSquare className="size-3.5" />
                    <span>Chat Koordinator</span>
                  </button>
                </div>

                {/* Visual Batch Traceability Passport (Figma 437:5541) */}
                {isPassportOpen && (
                  <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl p-3 flex items-center gap-3">
                    <div className="relative size-14 rounded-xl overflow-hidden shrink-0">
                      <Image
                        src="/images/pond-4.jpg"
                        alt={`Kolam Suplai ${order.species}`}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0 space-y-0.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0f172a]">
                          Batch #{order.id}
                          {order.allocationIds.length > 0
                            ? ` (${order.allocationIds.join(', ')})`
                            : ''}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-semibold text-[#0d9488]">
                          <CheckCircle2 className="size-3" />
                          Lolos Uji
                        </span>
                      </div>
                      <p className="text-[#475569]">
                        {order.species} • Ukuran {order.sizeGradeLabel} • Terverifikasi Sensor
                      </p>
                      <p className="text-[#0d9488] font-medium">
                        Pakan Sirkular: Maggot BSF Terverifikasi
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
