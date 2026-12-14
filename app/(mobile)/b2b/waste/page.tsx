'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Coins,
  Leaf,
  Minus,
  Plus,
  Truck,
  Utensils,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { POINTS_PER_KG, WASTE_CATEGORY_LABELS } from '@/lib/constants';
import { formatDateId, formatPoints, formatRupiah } from '@/lib/format';
import type { WasteCategory } from '@/lib/types';

export default function B2BWasteContributionPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);
  const contributions = useWastePointStore((s) => s.contributions);
  const submitWaste = useWastePointStore((s) => s.submitWaste);

  const [tab, setTab] = useState<'Setor Sampah' | 'Buku Kredit'>('Setor Sampah');
  const [category, setCategory] = useState<WasteCategory>('sisa_dapur');
  const [weightKg, setWeightKg] = useState<number>(42);
  const [pickupAddress, setPickupAddress] = useState<string>(
    currentUser?.address || ''
  );
  const [submitting, setSubmitting] = useState(false);

  const resolvedUserId = currentUser?.id ?? '';
  const contributorName = currentUser?.organizationName || currentUser?.name || 'Mitra B2B';
  const wallet = resolvedUserId ? getWalletByUserId(resolvedUserId) : undefined;

  const myContributions = contributions.filter(
    (c) => !resolvedUserId || c.contributorUserId === resolvedUserId
  );

  const totalWasteKg = wallet?.totalWasteContributedKg ?? 0;
  const balancePoints = wallet?.balancePoints ?? 0;
  const lifetimeSavedIdr = (wallet?.lifetimeEarnedPoints ?? 0) * 100;
  const co2PreventedKg = Math.round(totalWasteKg * 0.25);

  const estimatedPoints = Math.round(weightKg * POINTS_PER_KG);
  const estimatedRupiah = estimatedPoints * 100;

  const handleSchedulePickup = async () => {
    if (submitting) return;
    if (!resolvedUserId) {
      toast.error('Sesi akun tidak ditemukan.');
      return;
    }
    if (weightKg <= 0) {
      toast.error('Masukkan berat limbah minimal 1 kg');
      return;
    }
    if (!pickupAddress.trim()) {
      toast.error('Masukkan alamat penjemputan terlebih dahulu');
      return;
    }

    setSubmitting(true);
    try {
      const tomorrowIso = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const created = await submitWaste({
        contributorUserId: resolvedUserId,
        contributorName,
        contributorRole: 'b2b',
        category,
        categoryLabel: WASTE_CATEGORY_LABELS[category],
        estimatedKg: weightKg,
        pickupDate: tomorrowIso,
        pickupSlot: '08:00 - 10:00 WIB',
        pickupAddress: pickupAddress.trim(),
      });

      toast.success(
        `Penjemputan ${created.id} (${weightKg} kg) dijadwalkan! Estimasi +${estimatedPoints} Poin.`
      );
      setTab('Buku Kredit');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menjadwalkan penjemputan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-24">
      {/* Header (Figma 437:5579) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-4 py-3.5 flex items-center justify-between">
        <div>
          <h1 className="text-[19px] font-bold text-[#0f172a] leading-tight">
            Kontribusi Sirkular
          </h1>
          <p className="text-[11px] font-medium text-[#64748b]">
            Limbah ke Diskon Pengadaan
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
        {/* Section - Dampak & Penghematan (Figma 437:5591) */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="relative size-16 rounded-xl overflow-hidden shrink-0">
              <Image
                src="/images/bsf-batch-1.jpg"
                alt="Unit BSF Mitra Tambak"
                fill
                className="object-cover"
              />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-[28px] font-extrabold text-[#0f172a] leading-tight">
                {totalWasteKg} kg
              </p>
              <p className="text-[11.5px] font-medium text-[#0f172a]">
                Limbah dialihkan → Unit BSF
              </p>
            </div>

            <span className="rounded-full bg-[#ecfdf5] px-3 py-1.5 text-[11px] font-semibold text-[#0d9488] shrink-0">
              ESG
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl px-3 py-2">
              <p className="text-[11px] font-medium text-[#64748b]">
                Total Hemat
              </p>
              <p className="text-[14px] font-semibold text-[#00629b]">
                {formatRupiah(lifetimeSavedIdr)}
              </p>
            </div>
            <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl px-3 py-2">
              <p className="text-[11px] font-medium text-[#64748b]">
                Emisi Dicegah
              </p>
              <p className="text-[14px] font-semibold text-[#0f172a]">
                {co2PreventedKg} kg CO₂e
              </p>
            </div>
          </div>
        </div>

        {/* Mode Tablist (Figma 437:5612) */}
        <div className="bg-white border border-[#e8eef3] rounded-[14px] p-1 flex gap-1">
          {(['Setor Sampah', 'Buku Kredit'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`flex-1 h-9 rounded-[10px] text-[11.5px] font-medium transition ${
                tab === t
                  ? 'bg-[#00629b] text-white'
                  : 'text-[#64748b] hover:text-[#0f172a]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {tab === 'Setor Sampah' ? (
          <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3.5">
            <p className="text-[14px] font-semibold text-[#0f172a]">
              Jenis Limbah Terpilah
            </p>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'sisa_dapur', label: 'Sisa Dapur', icon: Utensils },
                  { id: 'sayur_buah', label: 'Sayur & Buah', icon: Leaf },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = category === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCategory(item.id)}
                    className={`h-10 rounded-xl border px-3 flex items-center justify-center gap-1.5 text-[11.5px] font-medium transition ${
                      active
                        ? 'bg-[#eff6ff] border-[1.5px] border-[#00629b] text-[#0f172a]'
                        : 'bg-[#f8fafc] border-[#e8eef3] text-[#475569]'
                    }`}
                  >
                    <Icon className="size-4 text-[#00629b]" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Weight Stepper */}
            <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl h-11 px-1.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setWeightKg((w) => Math.max(5, w - 5))}
                className="size-8 rounded-[10px] bg-white border border-[#e8eef3] flex items-center justify-center text-[#0f172a]"
                aria-label="Kurangi berat"
              >
                <Minus className="size-4" />
              </button>

              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  value={weightKg}
                  onChange={(e) =>
                    setWeightKg(Math.max(1, Number(e.target.value)))
                  }
                  className="w-14 text-center bg-transparent text-[14px] font-semibold text-[#0f172a] focus:outline-none"
                />
                <span className="text-[14px] font-semibold text-[#0f172a]">
                  kg
                </span>
              </div>

              <button
                type="button"
                onClick={() => setWeightKg((w) => w + 5)}
                className="size-8 rounded-[10px] bg-[#0d9488] text-white flex items-center justify-center"
                aria-label="Tambah berat"
              >
                <Plus className="size-4" />
              </button>
            </div>

            {/* Estimated Credit Row */}
            <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl px-3 py-2 flex items-center justify-between">
              <span className="text-[11.5px] font-medium text-[#0f172a]">
                Estimasi Kredit
              </span>
              <span className="text-[13.5px] font-semibold text-[#0d9488]">
                +{estimatedPoints} Poin ({formatRupiah(estimatedRupiah)})
              </span>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#64748b]">
                Alamat Penjemputan
              </span>
              <input
                type="text"
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder="Masukkan alamat lengkap dapur/restoran"
                className="w-full h-10 px-3 rounded-xl bg-[#f8fafc] border border-[#e8eef3] text-[12px] text-[#0f172a]"
              />
            </label>

            <div className="flex items-center gap-2 text-[11px] font-medium text-[#64748b]">
              <Truck className="size-4 text-[#00629b] shrink-0" />
              <span>Jemput Besok 08:00–10:00 → Unit BSF Mitra Fiscycle</span>
            </div>

            <button
              type="button"
              onClick={handleSchedulePickup}
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#00629b] hover:bg-[#005282] disabled:opacity-60 text-white text-[14px] font-semibold transition active:scale-[0.99]"
            >
              {submitting ? 'Menjadwalkan...' : 'Jadwalkan Penjemputan'}
            </button>
          </div>
        ) : (
          <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold text-[#0f172a]">
                Riwayat &amp; Ketertelusuran Limbah
              </h2>
              <Link
                href="/b2b/wallet"
                className="text-[11.5px] font-semibold text-[#00629b]"
              >
                Lihat Dompet →
              </Link>
            </div>

            <div className="space-y-2.5">
              {myContributions.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#0f172a]">
                      <span className="font-mono text-[#00629b]">{item.id}</span> ·{' '}
                      {item.actualKg ?? item.estimatedKg} kg ({item.categoryLabel})
                    </p>
                    <p className="text-[11px] text-[#64748b] truncate">
                      {formatDateId(item.pickupDate)} ·{' '}
                      {item.bsfBatchId
                        ? `Terhubung ${item.bsfBatchId}`
                        : 'Menunggu timbang admin'}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold shrink-0 ${
                      item.status === 'Diterima'
                        ? 'bg-[#ecfdf5] text-[#0d9488]'
                        : 'bg-[#fffbeb] text-[#b45309]'
                    }`}
                  >
                    {item.status === 'Diterima'
                      ? `+${item.pointsAwarded} Poin`
                      : item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
