'use client';

import React, { useState } from 'react';
import {
  BarChart3,
  Coins,
  Leaf,
  Recycle,
  Scale,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { formatNumberId, formatRupiah } from '@/lib/format';
import type { FishSpecies } from '@/lib/types';

type PeriodFilter = '7 Hari' | '30 Hari' | 'Kuartal Ini';

export default function AdminAnalyticsPage() {
  const [period, setPeriod] = useState<PeriodFilter>('30 Hari');
  const ponds = useMitraStore((s) => s.ponds);
  const bsfBatches = useMitraStore((s) => s.bsfBatches);
  const wallets = useWastePointStore((s) => s.wallets);
  const contributions = useWastePointStore((s) => s.contributions);
  const orders = useB2BCartStore((s) => s.orders);

  const totalBiomassKg = ponds.reduce((s, p) => s + (p.harvest.estimatedBiomassKg || 0), 0);
  const totalWasteKg = contributions
    .filter((c) => c.status === 'Diterima')
    .reduce((s, c) => s + (c.actualKg || c.estimatedKg), 0);
  const totalMaggotKg = bsfBatches.reduce((s, b) => s + b.estimatedMaggotYieldKg, 0);
  const totalAllocatedFeedKg = bsfBatches.reduce((s, b) => s + b.allocatedToFeedKg, 0);
  const totalFeedTargetKg = ponds.reduce((s, p) => s + (p.feed.dailyTargetKg || 0), 0);
  const bsfSubPct =
    totalFeedTargetKg > 0
      ? Math.min(100, Math.round((totalAllocatedFeedKg / (totalFeedTargetKg * 30 || 1)) * 100))
      : 0;
  const co2SavedTon = (totalWasteKg * 0.0008).toFixed(2).replace('.', ',');

  const walletArr = Object.values(wallets);
  const totalEarnedPts = walletArr.reduce((s, w) => s + (w.lifetimeEarnedPoints || 0), 0);
  const totalRedeemedPts = walletArr.reduce((s, w) => s + (w.lifetimeRedeemedPoints || 0), 0);
  const totalLiveWalletPts = walletArr.reduce((s, w) => s + w.balancePoints, 0);
  const totalGmvIdr = orders.reduce((s, o) => s + (o.totalIdr || 0), 0);
  const redeemRatioPct = totalEarnedPts > 0 ? Math.round((totalRedeemedPts / totalEarnedPts) * 100) : 0;

  const speciesStats = (['Nila', 'Bandeng', 'Lele', 'Udang Vaname'] as FishSpecies[]).map(
    (sp) => {
      const supplyKg = ponds
        .filter((p) => p.species === sp)
        .reduce((s, p) => s + (p.harvest.estimatedBiomassKg || 0), 0);
      const demandKg = orders
        .filter((o) => o.species === sp)
        .reduce((s, o) => s + (o.quantityKg || 0), 0);
      const utilPct =
        supplyKg > 0 ? Math.min(100, Math.round((demandKg / supplyKg) * 100)) : 0;
      return {
        species: sp,
        supplyTon: Number((supplyKg / 1000).toFixed(2)),
        demandTon: Number((demandKg / 1000).toFixed(2)),
        utilPct,
      };
    }
  );
  const maxTon = Math.max(
    1,
    ...speciesStats.map((x) => Math.max(x.supplyTon, x.demandTon))
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#e2e8f0] px-6 flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-bold text-[#0f172a] leading-tight">
            Analitik Platform &amp; Dampak Sirkular
          </h1>
          <p className="text-[12px] text-[#64748b]">
            Kinerja rantai pasok budidaya, efisiensi biokonversi BSF, dan ekonomi Eco-Points
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#f1f5f9] p-1 rounded-xl">
          {(['7 Hari', '30 Hari', 'Kuartal Ini'] as PeriodFilter[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition ${
                period === p
                  ? 'bg-white text-[#00629b] shadow-xs'
                  : 'text-[#64748b] hover:text-[#0f172a]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </header>

      <div className="p-6 max-w-[1440px] mx-auto space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748b]">
                Total Biomassa Panen
              </span>
              <span className="size-8 rounded-xl bg-[#eff6ff] text-[#00629b] flex items-center justify-center">
                <Scale className="size-4" />
              </span>
            </div>
            <p className="text-[26px] font-extrabold text-[#0f172a] tracking-tight">
              {(totalBiomassKg / 1000).toFixed(2).replace('.', ',')} ton
            </p>
            <p className="text-[11px] font-semibold text-[#0d9488] flex items-center gap-1">
              <TrendingUp className="size-3.5" />
              Dari {ponds.length} kolam terdaftar ({period})
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748b]">
                Limbah Terkonversi BSF
              </span>
              <span className="size-8 rounded-xl bg-[#e6f7f4] text-[#0d9488] flex items-center justify-center">
                <Recycle className="size-4" />
              </span>
            </div>
            <p className="text-[26px] font-extrabold text-[#0f172a] tracking-tight">
              {formatNumberId(totalWasteKg)} kg
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">
              Estimasi hasil {formatNumberId(totalMaggotKg)} kg maggot BSF
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748b]">
                Pakan BSF Teralokasi
              </span>
              <span className="size-8 rounded-xl bg-[#ecfdf5] text-[#059669] flex items-center justify-center">
                <Sprout className="size-4" />
              </span>
            </div>
            <p className="text-[26px] font-extrabold text-[#0f172a] tracking-tight">
              {formatNumberId(totalAllocatedFeedKg)} kg
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">
              Rasio substitusi pakan {bsfSubPct}% terhadap target siklus
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#64748b]">
                Reduksi Emisi Karbon
              </span>
              <span className="size-8 rounded-xl bg-[#f0fdfa] text-[#0d9488] flex items-center justify-center">
                <Leaf className="size-4" />
              </span>
            </div>
            <p className="text-[26px] font-extrabold text-[#0f172a] tracking-tight">
              {co2SavedTon} t CO₂e
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">
              Dihitung dari limbah organik terverifikasi
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-bold text-[#0f172a] flex items-center gap-2">
                  <BarChart3 className="size-4 text-[#00629b]" />
                  Kapasitas Komoditas vs Permintaan Pesanan
                </h2>
                <p className="text-[12px] text-[#64748b]">
                  Sebaran pasokan panen kolam dan total permintaan order aktif ({period})
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#0f172a]">
                  <span className="size-2.5 rounded-sm bg-[#00629b]" />
                  Pasokan (ton)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#0f172a]">
                  <span className="size-2.5 rounded-sm bg-[#0d9488]" />
                  Permintaan (ton)
                </span>
              </div>
            </div>

            <div className="space-y-4">
              {speciesStats.map((item) => {
                const supplyWidth = Math.round((item.supplyTon / maxTon) * 100);
                const demandWidth = Math.round((item.demandTon / maxTon) * 100);
                return (
                  <div
                    key={item.species}
                    className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="font-bold text-[#0f172a]">{item.species}</span>
                      <span className="font-semibold text-[#0c6b98]">
                        Utilisasi {item.utilPct}%
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-3">
                        <span className="w-28 text-[11px] text-[#64748b]">
                          Pasokan ({item.supplyTon} t)
                        </span>
                        <div className="flex-1 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#00629b]"
                            style={{ width: `${supplyWidth}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="w-28 text-[11px] text-[#64748b]">
                          Pesanan ({item.demandTon} t)
                        </span>
                        <div className="flex-1 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0d9488]"
                            style={{ width: `${demandWidth}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#e2e8f0] rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold text-[#0f172a] flex items-center gap-2">
                  <Coins className="size-4 text-[#0d9488]" />
                  Tokenomics Eco-Points
                </h2>
                <p className="text-[12px] text-[#64748b]">
                  Sirkulasi insentif limbah menjadi diskon ikan
                </p>
              </div>
              <span className="rounded-full bg-[#e6f7f4] px-2.5 py-1 text-[11px] font-bold text-[#0d9488]">
                {walletArr.length} dompet aktif
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5">
                <p className="text-[11px] text-[#64748b]">Total Poin Diterbitkan</p>
                <p className="text-[20px] font-extrabold text-[#0f172a] mt-0.5">
                  {formatNumberId(totalEarnedPts)}
                </p>
                <p className="text-[10px] text-[#0d9488] font-semibold mt-1">
                  10 Poin / kg limbah
                </p>
              </div>
              <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5">
                <p className="text-[11px] text-[#64748b]">Total Poin Ditukar</p>
                <p className="text-[20px] font-extrabold text-[#00629b] mt-0.5">
                  {formatNumberId(totalRedeemedPts)}
                </p>
                <p className="text-[10px] text-[#64748b] font-semibold mt-1">
                  {redeemRatioPct}% rasio penukaran
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#00629b] text-white p-4 space-y-1.5">
              <p className="text-[11px] text-sky-100 font-medium">
                Nilai Transaksi Tercatat (GMV Platform)
              </p>
              <p className="text-[24px] font-extrabold tracking-tight">
                {formatRupiah(totalGmvIdr)}
              </p>
              <p className="text-[11px] text-sky-100">
                Terhubung ke {ponds.length} kolam aktif, {bsfBatches.length} batch BSF, &amp; {orders.length} pesanan B2B/B2C ({totalLiveWalletPts.toLocaleString('id-ID')} poin beredar).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
