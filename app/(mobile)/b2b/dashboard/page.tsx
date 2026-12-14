'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Coins,
  Package,
  Recycle,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import {
  formatDateId,
  formatPoints,
  formatRupiah,
  formatWeightKg,
} from '@/lib/format';
import type { FishSpecies } from '@/lib/types';

export default function B2BDashboardPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const ponds = useMitraStore((s) => s.ponds);
  const orders = useB2BCartStore((s) => s.orders);
  const updateB2BDraft = useB2BCartStore((s) => s.updateB2BDraft);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);
  const contributions = useWastePointStore((s) => s.contributions);

  const resolvedUserId = currentUser?.id ?? '';
  const wallet = resolvedUserId ? getWalletByUserId(resolvedUserId) : undefined;

  const myOrders = orders.filter(
    (o) =>
      o.buyerChannel === 'b2b' &&
      (!resolvedUserId || o.buyerUserId === resolvedUserId)
  );
  const activeOrderCount = myOrders.filter((o) => o.status !== 'Selesai').length;
  const myContributions = contributions.filter(
    (c) => !resolvedUserId || c.contributorUserId === resolvedUserId
  );

  const balancePoints = wallet?.balancePoints ?? 0;
  const totalWasteKg = wallet?.totalWasteContributedKg ?? 0;
  const latestOrder = myOrders[0];

  const upcomingHarvests = (['Nila', 'Bandeng', 'Lele', 'Udang Vaname'] as FishSpecies[]).map(
    (sp, i) => {
      const matching = ponds.filter((p) => p.species === sp);
      const totalKg = matching.reduce((s, p) => s + (p.harvest.estimatedBiomassKg || 0), 0);
      const windowStart = matching[0]?.harvest.windowStart;
      return {
        id: `harv-${sp.toLowerCase().replace(/\s+/g, '-')}`,
        dateBadge: windowStart ? formatDateId(windowStart) : 'Siap Pasok',
        title: `${sp} • Sirkular BSF`,
        subtitle:
          totalKg > 0
            ? `${formatWeightKg(totalKg)} • ${matching.length} kolam`
            : 'Pre-order terjadwal',
        image: matching[0]?.imageUrl || `/images/pond-${(i % 4) + 3}.jpg`,
        species: sp,
      };
    }
  );

  const handleQuickReorder = () => {
    updateB2BDraft({
      species: latestOrder?.species || 'Nila',
      sizeGradeLabel: latestOrder?.sizeGradeLabel || '300-400g/ekor',
      quantityKg: latestOrder?.quantityKg || 500,
    });
    router.push('/b2b/procurement');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-24">
      {/* B2B Top Header Bar (Figma 437:5219) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-4 py-3.5 flex items-center justify-between">
        <div>
          <h1 className="text-[19px] font-bold text-[#0f172a] leading-tight">
            {currentUser?.organizationName || 'Mitra B2B Horeka'}
          </h1>
          <p className="text-[11px] font-medium text-[#64748b]">
            Mitra Dapur Sirkular · {currentUser?.name || 'Mitra'}
          </p>
        </div>

        <Link
          href="/b2b/wallet"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#ecfdf5] border border-[#99f6e4] px-3 py-1.5 text-[11.5px] font-semibold text-[#0d9488]"
        >
          <Coins className="size-3.5" />
          <span>{formatPoints(balancePoints)}</span>
        </Link>
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* 3 Mini KPI Tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-3 space-y-1">
            <Package className="size-4 text-[#00629b]" />
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {activeOrderCount} Aktif
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">
              Pesanan Ikan
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-3 space-y-1">
            <Recycle className="size-4 text-[#0d9488]" />
            <p className="text-[14px] font-semibold text-[#0f172a]">
              {formatWeightKg(totalWasteKg)}
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">
              Limbah/Total
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-3 space-y-1">
            <Award className="size-4 text-[#0c6b98]" />
            <p className="text-[14px] font-semibold text-[#0f172a]">98,4%</p>
            <p className="text-[11px] font-medium text-[#64748b]">Skor SLA</p>
          </div>
        </div>

        {/* Pesan Ulang & Kontrak Aktif Card (Figma 437:5281) */}
        <div className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1">
                {['Sen', 'Rab', 'Jum'].map((day) => (
                  <span
                    key={day}
                    className="rounded-full bg-[#ebf5fa] px-2 py-0.5 text-[11px] font-medium text-[#0c6b98]"
                  >
                    {day}
                  </span>
                ))}
              </div>
              <p className="text-[14px] font-semibold text-[#0f172a]">
                {latestOrder
                  ? `${latestOrder.quantityKg} kg ${latestOrder.species} (${latestOrder.frequency})`
                  : 'Belum ada kontrak rutin aktif'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleQuickReorder}
              className="h-9 px-3.5 rounded-full bg-[#0c6b98] hover:bg-[#005282] text-white text-[11px] font-medium shrink-0 transition"
            >
              Pesan Ulang
            </button>
          </div>

          <div className="border-t border-[#e2e8f0] pt-2.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium">
              <span className="text-[#64748b]">
                {latestOrder ? `Order #${latestOrder.id}` : 'Siap pengadaan pertama'}
              </span>
              <span className="text-[#0c6b98]">
                {latestOrder ? latestOrder.status : `${myOrders.length} pesanan`}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#f1f5f9] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0d9488]"
                style={{ width: latestOrder?.status === 'Selesai' ? '100%' : '65%' }}
              />
            </div>
          </div>
        </div>

        {/* Panen Mendatang Horizontal Cards (Figma 437:5303) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">
              Panen Mendatang
            </h2>
            <Link
              href="/b2b/procurement"
              className="text-[11.5px] font-medium text-[#00629b]"
            >
              Lihat Katalog
            </Link>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1 no-scrollbar">
            {upcomingHarvests.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  updateB2BDraft({ species: item.species });
                  router.push('/b2b/procurement');
                }}
                className="w-[180px] shrink-0 bg-white border border-[#e8eef3] rounded-2xl overflow-hidden text-left hover:border-[#00629b] transition"
              >
                <div className="relative h-24 w-full">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    className="object-cover"
                  />
                  <span className="absolute bottom-2 left-2 rounded-lg bg-[#0d9488] px-2 py-0.5 text-[11px] font-medium text-white">
                    {item.dateBadge}
                  </span>
                </div>
                <div className="p-2.5 space-y-0.5">
                  <p className="text-[13.5px] font-semibold text-[#0f172a] truncate">
                    {item.title}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748b]">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Active Orders & Latest Waste Tracking */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Status Pengadaan &amp; Setoran Terbaru
            </h2>
            <Link
              href="/b2b/orders"
              className="text-[11.5px] font-medium text-[#00629b] inline-flex items-center gap-1"
            >
              <span>Semua</span>
              <ArrowRight className="size-3" />
            </Link>
          </div>

          <div className="space-y-2">
            {myOrders.slice(0, 2).map((order) => (
              <Link
                key={order.id}
                href="/b2b/orders"
                className="flex items-center justify-between rounded-xl bg-[#f8fafc] border border-[#e8eef3] px-3 py-2.5"
              >
                <div>
                  <p className="text-[13px] font-semibold text-[#0f172a]">
                    #{order.id} · {order.quantityKg} kg {order.species}
                  </p>
                  <p className="text-[11px] text-[#64748b]">
                    {formatDateId(order.deliveryDate)} · {formatRupiah(order.totalIdr)}
                  </p>
                </div>
                <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#00629b]">
                  {order.status}
                </span>
              </Link>
            ))}

            {myContributions.slice(0, 2).map((contrib) => (
              <Link
                key={contrib.id}
                href="/b2b/waste"
                className="flex items-center justify-between rounded-xl bg-[#f8fafc] border border-[#e8eef3] px-3 py-2.5"
              >
                <div>
                  <p className="text-[13px] font-semibold text-[#0f172a]">
                    #{contrib.id} · {contrib.actualKg ?? contrib.estimatedKg} kg Limbah
                  </p>
                  <p className="text-[11px] text-[#64748b]">
                    {contrib.bsfBatchId ? `Dialokasikan ke ${contrib.bsfBatchId}` : 'Menunggu timbangan admin'}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold ${
                    contrib.status === 'Diterima'
                      ? 'bg-[#ecfdf5] text-[#0d9488]'
                      : 'bg-[#fffbeb] text-[#b45309]'
                  }`}
                >
                  {contrib.status}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
