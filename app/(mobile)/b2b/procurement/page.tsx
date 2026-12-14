'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Coins,
  Minus,
  Plus,
  Search,
  Sparkles,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import {
  B2B_PRICE_PER_KG,
  MIN_B2B_ORDER_KG,
  SIZE_GRADE_OPTIONS,
} from '@/lib/constants';
import { formatPoints, formatRupiah } from '@/lib/format';
import type { FishSpecies, OrderFrequency } from '@/lib/types';

interface B2BCatalogItem {
  id: string;
  species: FishSpecies;
  title: string;
  sizeGradeLabel: string;
  pricePerKgIdr: number;
  imageUrl: string;
}

const B2B_CATALOG_DEFS: B2BCatalogItem[] = [
  {
    id: 'cat-nila',
    species: 'Nila',
    title: 'Nila Merah • 300–400 g',
    sizeGradeLabel: '300-400g/ekor',
    pricePerKgIdr: B2B_PRICE_PER_KG.Nila,
    imageUrl: '/images/pond-4.jpg',
  },
  {
    id: 'cat-bandeng',
    species: 'Bandeng',
    title: 'Bandeng Segar • 400–600 g',
    sizeGradeLabel: '400-600g/ekor',
    pricePerKgIdr: B2B_PRICE_PER_KG.Bandeng,
    imageUrl: '/images/pond-3.jpg',
  },
  {
    id: 'cat-lele',
    species: 'Lele',
    title: 'Lele Sirkular • 125–170 g',
    sizeGradeLabel: '125-170g/ekor',
    pricePerKgIdr: B2B_PRICE_PER_KG.Lele,
    imageUrl: '/images/pond-6.jpg',
  },
  {
    id: 'cat-udang',
    species: 'Udang Vaname',
    title: 'Udang Vaname • Size 50',
    sizeGradeLabel: '50 ekor/kg',
    pricePerKgIdr: B2B_PRICE_PER_KG['Udang Vaname'],
    imageUrl: '/images/pond-5.jpg',
  },
];

const FREQUENCIES: OrderFrequency[] = [
  'Sekali',
  'Mingguan',
  'Dua Mingguan',
  'Bulanan',
];

export default function B2BProcurementPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const ponds = useMitraStore((s) => s.ponds);
  const farm = useMitraStore((s) => s.farm);
  const b2bDraft = useB2BCartStore((s) => s.b2bDraft);
  const b2bRedeemPoints = useB2BCartStore((s) => s.b2bRedeemPoints);
  const updateB2BDraft = useB2BCartStore((s) => s.updateB2BDraft);
  const setB2BRedeemPoints = useB2BCartStore((s) => s.setB2BRedeemPoints);
  const computeB2BCheckoutTotals = useB2BCartStore(
    (s) => s.computeB2BCheckoutTotals
  );
  const submitB2BOrder = useB2BCartStore((s) => s.submitB2BOrder);

  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);

  const [modeTab, setModeTab] = useState<'Katalog' | 'Kontrak' | 'Ajukan'>(
    'Katalog'
  );
  const [speciesFilter, setSpeciesFilter] = useState<'Semua' | FishSpecies>(
    'Semua'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const buyer = currentUser
    ? currentUser
    : {
        id: '',
        name: 'Mitra B2B',
        organizationName: 'Mitra B2B Horeka',
        email: '',
        phone: '',
        avatarInitials: 'MB',
        role: 'b2b' as const,
      };

  const wallet = buyer.id ? getWalletByUserId(buyer.id) : undefined;
  const balancePoints = wallet?.balancePoints ?? 0;
  const totals = computeB2BCheckoutTotals(balancePoints);

  const catalogWithStock = B2B_CATALOG_DEFS.map((item) => {
    const stockKg = ponds
      .filter((p) => p.species === item.species)
      .reduce((s, p) => s + (p.harvest.estimatedBiomassKg || 0), 0);
    return {
      ...item,
      stockLabel:
        stockKg > 0 ? `${Math.round(stockKg)} kg terestimasi` : 'Pre-order terjadwal',
    };
  });

  const filteredCatalog = catalogWithStock.filter((item) => {
    const matchSpecies =
      speciesFilter === 'Semua' || item.species === speciesFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.species.toLowerCase().includes(q);
    return matchSpecies && matchSearch;
  });

  const makmurShareKg = Math.round(b2bDraft.quantityKg * 0.6);
  const deltaShareKg = b2bDraft.quantityKg - makmurShareKg;

  const handleSubmitOrder = async () => {
    if (submitting) return;
    if (!buyer.id) {
      toast.error('Sesi pengguna tidak ditemukan.');
      return;
    }
    if (b2bDraft.quantityKg < MIN_B2B_ORDER_KG) {
      toast.error(`Minimal pengadaan B2B adalah ${MIN_B2B_ORDER_KG} kg`);
      return;
    }

    setSubmitting(true);
    try {
      const order = await submitB2BOrder(buyer, balancePoints);
      toast.success(`Pesanan B2B ${order.id} berhasil diajukan!`);
      router.push('/b2b/orders');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengajukan pesanan B2B.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-24">
      {/* Header (Figma 437:5356) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-4 py-3.5 flex items-center justify-between">
        <div>
          <h1 className="text-[19px] font-bold text-[#0f172a] leading-tight">
            Katalog &amp; Pengadaan
          </h1>
          <p className="text-[11px] font-medium text-[#64748b]">
            Multi-Farm Auto-Supply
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
        {/* Mode Tablist (Figma 437:5368) */}
        <div className="bg-white border border-[#e8eef3] rounded-[14px] p-1 flex gap-1">
          {(['Katalog', 'Kontrak', 'Ajukan'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setModeTab(tab)}
              className={`flex-1 h-9 rounded-[10px] text-[11.5px] font-medium transition ${
                modeTab === tab
                  ? 'bg-[#00629b] text-white'
                  : 'text-[#64748b] hover:text-[#0f172a]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {modeTab === 'Katalog' && (
          <>
            {/* Search & Date Pill */}
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="size-4 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari ikan, ukuran, atau jadwal..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#e8eef3] text-[12.5px] focus:outline-none focus:border-[#00629b]"
                />
              </div>
              <div className="h-10 px-3 rounded-xl bg-white border border-[#e8eef3] flex items-center text-[11px] font-medium text-[#0f172a] shrink-0">
                {b2bDraft.deliveryDate}
              </div>
            </div>

            {/* Commodity Filters */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {(['Semua', 'Nila', 'Bandeng', 'Lele', 'Udang Vaname'] as const).map(
                (sp) => (
                  <button
                    key={sp}
                    type="button"
                    onClick={() => setSpeciesFilter(sp)}
                    className={`h-8 px-3 rounded-full text-[11px] font-medium shrink-0 border transition ${
                      speciesFilter === sp
                        ? 'bg-[#00629b] text-white border-[#00629b]'
                        : 'bg-white text-[#0f172a] border-[#e8eef3]'
                    }`}
                  >
                    {sp}
                  </button>
                )
              )}
            </div>

            {/* Visual Supply Catalog Cards (Figma 437:5397) */}
            <div className="space-y-2.5">
              {filteredCatalog.map((item) => {
                const isSelected = b2bDraft.species === item.species;
                return (
                  <div
                    key={item.id}
                    className={`bg-white border rounded-2xl p-3 flex items-center gap-3 transition ${
                      isSelected
                        ? 'border-[#00629b] ring-1 ring-[#00629b]'
                        : 'border-[#e8eef3]'
                    }`}
                  >
                    <div className="relative size-14 rounded-xl overflow-hidden shrink-0">
                      <Image
                        src={item.imageUrl}
                        alt={item.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13.5px] font-semibold text-[#0f172a] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-medium text-[#64748b]">
                        {formatRupiah(item.pricePerKgIdr)}/kg • {item.stockLabel}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateB2BDraft({
                          species: item.species,
                          sizeGradeLabel: item.sizeGradeLabel,
                        })
                      }
                      className={`h-8 px-3 rounded-full text-[11px] font-medium shrink-0 transition ${
                        isSelected
                          ? 'bg-[#00629b] text-white'
                          : 'bg-[#f8fafc] border border-[#e8eef3] text-[#00629b]'
                      }`}
                    >
                      {isSelected ? 'Dipilih' : 'Pilih'}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {modeTab === 'Kontrak' && (
          <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
            <p className="text-[14px] font-semibold text-[#0f172a]">
              Frekuensi Pengiriman &amp; Kontrak Rutin
            </p>
            <div className="grid grid-cols-2 gap-2">
              {FREQUENCIES.map((freq) => (
                <button
                  key={freq}
                  type="button"
                  onClick={() => updateB2BDraft({ frequency: freq })}
                  className={`py-2.5 px-3 rounded-xl text-[12px] font-semibold border transition ${
                    b2bDraft.frequency === freq
                      ? 'bg-[#00629b] text-white border-[#00629b]'
                      : 'bg-[#f8fafc] text-[#475569] border-[#e8eef3]'
                  }`}
                >
                  {freq}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <p className="text-[12px] font-semibold text-[#64748b]">
                Grade Ukuran Komoditas ({b2bDraft.species})
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SIZE_GRADE_OPTIONS[b2bDraft.species].map((grade) => (
                  <button
                    key={grade}
                    type="button"
                    onClick={() => updateB2BDraft({ sizeGradeLabel: grade })}
                    className={`px-3 py-1.5 rounded-lg text-[11.5px] font-medium border ${
                      b2bDraft.sizeGradeLabel === grade
                        ? 'bg-[#eff6ff] border-[#00629b] text-[#00629b]'
                        : 'bg-[#f8fafc] border-[#e8eef3] text-[#64748b]'
                    }`}
                  >
                    {grade}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {modeTab === 'Ajukan' && (
          <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
            <p className="text-[14px] font-semibold text-[#0f172a]">
              Jadwal &amp; Lokasi Pengantaran B2B
            </p>
            <div className="space-y-1">
              <label className="text-[11.5px] font-semibold text-[#64748b]">
                Tanggal Kirim Target
              </label>
              <input
                type="date"
                value={b2bDraft.deliveryDate}
                onChange={(e) =>
                  updateB2BDraft({ deliveryDate: e.target.value })
                }
                className="w-full h-10 px-3 rounded-xl bg-[#f8fafc] border border-[#e8eef3] text-[13px] font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11.5px] font-semibold text-[#64748b]">
                Alamat Dapur / Gudang
              </label>
              <textarea
                rows={2}
                value={b2bDraft.deliveryAddress}
                onChange={(e) =>
                  updateB2BDraft({ deliveryAddress: e.target.value })
                }
                className="w-full p-3 rounded-xl bg-[#f8fafc] border border-[#e8eef3] text-[12.5px] font-medium"
              />
            </div>
          </div>
        )}

        {/* Section - AI Auto-Supply Multi-Farm (Figma 437:5425) */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Sparkles className="size-4 text-[#00629b]" />
              <h2 className="text-[14px] font-semibold text-[#0f172a]">
                AI Auto-Supply
              </h2>
            </div>
            <span className="rounded-full bg-[#f8fafc] border border-[#e8eef3] px-2.5 py-0.5 text-[11px] font-medium text-[#0f172a]">
              2 Tambak Digabung
            </span>
          </div>

          {/* Multi-Farm Consolidation Visual Flow */}
          <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl p-3 flex items-center justify-between gap-2 text-[11px]">
            <div className="space-y-1.5 shrink-0">
              <div className="rounded-lg bg-white border border-[#e2e8f0] px-2.5 py-1 font-semibold text-[#0f172a]">
                {farm.name || 'Tambak Utama'} • {makmurShareKg} kg
              </div>
              <div className="rounded-lg bg-white border border-[#e2e8f0] px-2.5 py-1 font-semibold text-[#0f172a]">
                Mitra Cadangan • {deltaShareKg} kg
              </div>
            </div>
            <div className="h-px flex-1 bg-[#cbd5e1]" />
            <div className="rounded-xl bg-[#0d9488] text-white px-3 py-2 text-center shrink-0">
              <p className="font-bold flex items-center justify-center gap-1">
                <Truck className="size-3.5" />1 Armada
              </p>
              <p className="text-[10px] text-[#e6f7f4]">07:00 WIB • Segar</p>
            </div>
          </div>

          {/* Volume Stepper + Presets */}
          <div className="space-y-2">
            <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl h-11 px-1.5 flex items-center justify-between">
              <button
                type="button"
                onClick={() =>
                  updateB2BDraft({
                    quantityKg: Math.max(
                      MIN_B2B_ORDER_KG,
                      b2bDraft.quantityKg - 50
                    ),
                  })
                }
                className="size-8 rounded-[10px] bg-white border border-[#e8eef3] flex items-center justify-center text-[#0f172a]"
                aria-label="Kurangi volume"
              >
                <Minus className="size-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={MIN_B2B_ORDER_KG}
                  step={50}
                  value={b2bDraft.quantityKg}
                  onChange={(e) =>
                    updateB2BDraft({
                      quantityKg: Math.max(0, Number(e.target.value)),
                    })
                  }
                  className="w-16 text-center bg-transparent text-[14px] font-semibold text-[#0f172a] focus:outline-none"
                />
                <span className="text-[13px] font-semibold text-[#0f172a]">
                  kg {b2bDraft.species}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateB2BDraft({ quantityKg: b2bDraft.quantityKg + 50 })
                }
                className="size-8 rounded-[10px] bg-[#0d9488] text-white flex items-center justify-center"
                aria-label="Tambah volume"
              >
                <Plus className="size-4" />
              </button>
            </div>

            <div className="flex gap-1.5">
              {[200, 500, 1000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateB2BDraft({ quantityKg: preset })}
                  className={`flex-1 py-1 rounded-lg text-[11px] font-semibold border ${
                    b2bDraft.quantityKg === preset
                      ? 'bg-[#eff6ff] border-[#00629b] text-[#00629b]'
                      : 'bg-[#f8fafc] border-[#e8eef3] text-[#64748b]'
                  }`}
                >
                  {preset.toLocaleString('id-ID')} kg
                </button>
              ))}
            </div>
          </div>

          {/* Circular Points Redemption Toggle */}
          <button
            type="button"
            disabled={balancePoints <= 0}
            onClick={() => setB2BRedeemPoints(!b2bRedeemPoints)}
            className={`w-full rounded-xl border px-3 py-2.5 flex items-center justify-between transition text-left ${
              b2bRedeemPoints
                ? 'bg-[#ecfdf5] border-[#0d9488]'
                : 'bg-[#f8fafc] border-[#e8eef3]'
            }`}
          >
            <div>
              <p className="text-[11.5px] font-semibold text-[#0f172a]">
                {b2bRedeemPoints
                  ? `Pakai ${formatPoints(totals.redeemablePoints)} Sirkular (-${formatRupiah(totals.discountIdr)})`
                  : `Tukar Poin Sirkular (Saldo: ${formatPoints(balancePoints)})`}
              </p>
              <p className="text-[10.5px] text-[#64748b]">
                Ongkir rantai dingin {formatRupiah(totals.shippingIdr)} · Subtotal {formatRupiah(totals.subtotalIdr)}
              </p>
            </div>

            <span
              className={`size-5 rounded-md flex items-center justify-center border ${
                b2bRedeemPoints
                  ? 'bg-[#0d9488] border-[#0d9488] text-white'
                  : 'bg-white border-[#cbd5e1]'
              }`}
            >
              {b2bRedeemPoints && <Check className="size-3.5" />}
            </span>
          </button>

          {/* Footer Total & Submit CTA */}
          <div className="pt-1 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-[#64748b]">
                Total Bayar Bersih
              </p>
              <p className="text-[17px] font-bold text-[#0f172a]">
                {formatRupiah(totals.totalIdr)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleSubmitOrder}
              className="h-10 px-5 rounded-xl bg-[#00629b] hover:bg-[#005282] text-white text-[13.5px] font-semibold transition active:scale-[0.98]"
            >
              Buat Pesanan
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
