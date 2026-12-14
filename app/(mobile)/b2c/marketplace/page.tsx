'use client';

import React, { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Coins,
  Fish,
  Heart,
  MapPin,
  Plus,
  Search,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatPoints, formatRupiah } from '@/lib/format';
import type { FishSpecies } from '@/lib/types';

const SPECIES_FILTERS: Array<'Semua' | FishSpecies> = [
  'Semua',
  'Nila',
  'Bandeng',
  'Lele',
  'Udang Vaname',
];

export default function B2CMarketplacePage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const retailCatalog = useB2BCartStore((s) => s.retailCatalog);
  const b2cCart = useB2BCartStore((s) => s.b2cCart);
  const addToB2CCart = useB2BCartStore((s) => s.addToB2CCart);
  const farm = useMitraStore((s) => s.farm);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecies, setSelectedSpecies] = useState<'Semua' | FishSpecies>('Semua');
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  const userId = currentUser?.id ?? '';
  const wallet = userId ? getWalletByUserId(userId) : undefined;
  const balancePoints = wallet?.balancePoints ?? 0;

  const featuredFarms = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; location: string; image: string; speciesList: Set<string> }
    >();
    for (const p of retailCatalog) {
      const fId = encodeURIComponent(p.farmName || farm.name || 'Tambak Mitra');
      const entry = map.get(fId) ?? {
        id: fId,
        name: p.farmName || farm.name || 'Tambak Mitra Fiscycle',
        location: farm.city ? `${farm.city}, ${farm.province || 'Indonesia'}` : 'Terverifikasi IoT',
        image: p.imageUrl || '/images/pond-4.jpg',
        speciesList: new Set<string>(),
      };
      entry.speciesList.add(p.species);
      map.set(fId, entry);
    }
    return Array.from(map.values()).map((f) => ({
      id: f.id,
      name: f.name,
      location: f.location,
      harvestTime: 'Panen Terjadwal Hari Ini',
      image: f.image,
      speciesNote: Array.from(f.speciesList).join(' & '),
    }));
  }, [retailCatalog, farm]);

  const filteredProducts = useMemo(() => {
    return retailCatalog.filter((product) => {
      const matchSpecies =
        selectedSpecies === 'Semua' || product.species === selectedSpecies;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.farmName.toLowerCase().includes(q) ||
        product.species.toLowerCase().includes(q);
      return matchSpecies && matchQuery;
    });
  }, [retailCatalog, selectedSpecies, searchQuery]);

  const totalCartKg = b2cCart.reduce((sum, item) => sum + item.quantityKg, 0);
  const totalCartIdr = b2cCart.reduce(
    (sum, item) => sum + item.quantityKg * item.product.pricePerKgIdr,
    0
  );

  const toggleFavorite = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-32">
      {/* Top White Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-5 pt-4 pb-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-[#64748b]">
              Halo, {currentUser?.name ?? 'Ibu Sari Wulandari'}
            </p>
            <h1 className="text-[20px] font-bold text-[#0f172a] tracking-tight">
              Pasar Ikan Segar
            </h1>
          </div>

          <Link
            href="/b2c/wallet"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f7f4] border border-[#99f6e4] px-3 py-1.5 text-[12px] font-bold text-[#0d9488]"
          >
            <Coins className="size-3.5" />
            <span>{formatPoints(balancePoints)}</span>
          </Link>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="size-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ikan nila, bandeng, atau tambak..."
            className="w-full h-10 pl-10 pr-4 rounded-xl bg-[#f8fafc] border border-[#e8eef3] text-[13px] text-[#0f172a] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#00629b]"
          />
        </div>
      </header>

      <div className="px-5 pt-4 space-y-5">
        {/* Species Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {SPECIES_FILTERS.map((species) => {
            const active = selectedSpecies === species;
            return (
              <button
                key={species}
                type="button"
                onClick={() => setSelectedSpecies(species)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition border ${
                  active
                    ? 'bg-[#00629b] text-white border-[#00629b]'
                    : 'bg-white text-[#475569] border-[#e8eef3] hover:bg-slate-50'
                }`}
              >
                {species}
              </button>
            );
          })}
        </div>

        {/* Eco Courier Highlight Banner */}
        <Link
          href="/b2c/waste"
          className="block rounded-2xl bg-[#e6f7f4] border border-[#99f6e4] p-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0d9488]">
                <ShieldCheck className="size-3.5" />
                Fiscycle Circular Delivery
              </span>
              <p className="text-[14px] font-bold text-[#0f172a] leading-snug">
                Pesan ikan segar &amp; tukar sampah dapur jadi Eco-Points
              </p>
              <p className="text-[12px] text-[#475569]">
                1 kg sampah organik = +10 Poin (Rp 1.000 potongan)
              </p>
            </div>
            <span className="shrink-0 size-9 rounded-full bg-[#0d9488] text-white flex items-center justify-center">
              <ArrowRight className="size-4" />
            </span>
          </div>
        </Link>

        {/* Tambak Mitra Terdekat */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#0f172a]">
              Tambak Mitra Terdekat
            </h2>
            <span className="text-[11px] font-semibold text-[#0d9488]">
              Terverifikasi IoT
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {featuredFarms.map((f) => (
              <Link
                key={f.id}
                href={`/b2c/farms/${f.id}`}
                className="bg-white border border-[#e8eef3] rounded-2xl p-3 flex items-center gap-3 shadow-xs hover:border-[#00629b] transition"
              >
                <div className="relative size-16 rounded-xl overflow-hidden shrink-0">
                  <Image
                    src={f.image}
                    alt={f.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-bold text-[#0f172a] truncate">
                    {f.name}
                  </p>
                  <p className="text-[12px] text-[#64748b] flex items-center gap-1 mt-0.5">
                    <MapPin className="size-3 text-[#00629b]" />
                    <span>{f.location}</span>
                  </p>
                  <p className="text-[11px] font-semibold text-[#0d9488] mt-1">
                    {f.harvestTime} · {f.speciesNote}
                  </p>
                </div>
                <ArrowRight className="size-4 text-[#94a3b8] shrink-0" />
              </Link>
            ))}
          </div>
        </section>

        {/* Panen Segar Hari Ini (2-col grid matching 3.01 / 3.02) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#0f172a]">
              Panen Segar Hari Ini
            </h2>
            <span className="text-[12px] text-[#64748b]">
              {filteredProducts.length} produk
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="bg-white border border-[#e8eef3] rounded-2xl p-8 text-center space-y-2">
              <Fish className="size-8 text-[#94a3b8] mx-auto" />
              <p className="text-[14px] font-bold text-[#0f172a]">
                Ikan tidak ditemukan
              </p>
              <p className="text-[12px] text-[#64748b]">
                Coba ubah kata kunci pencarian atau pilih kategori Lainnya.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {filteredProducts.map((product) => {
                const isFav = !!favorites[product.id];
                const inCart = b2cCart.find((c) => c.product.id === product.id);
                return (
                  <div
                    key={product.id}
                    className="bg-white border border-[#e8eef3] rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between"
                  >
                    <Link href={`/b2c/products/${product.id}`} className="block">
                      <div className="relative h-28 w-full">
                        <Image
                          src={product.imageUrl}
                          alt={product.name}
                          fill
                          className="object-cover"
                        />
                        <button
                          type="button"
                          aria-label="Favorit"
                          onClick={(e) => toggleFavorite(e, product.id)}
                          className="absolute top-2 right-2 size-7 rounded-full bg-white/95 backdrop-blur-xs flex items-center justify-center shadow-xs"
                        >
                          <Heart
                            className={`size-3.5 ${
                              isFav
                                ? 'fill-rose-500 text-rose-500'
                                : 'text-[#64748b]'
                            }`}
                          />
                        </button>
                        <span className="absolute bottom-2 left-2 rounded-sm bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          Panen Pagi Ini
                        </span>
                      </div>

                      <div className="p-3 pb-2 space-y-1">
                        <h3 className="text-[13px] font-bold text-[#0f172a] leading-snug line-clamp-2">
                          {product.name}
                        </h3>
                        <div className="flex items-center gap-1 text-[10.5px]">
                          <Star className="size-3 fill-amber-400 text-amber-400" />
                          <span className="font-bold text-[#0f172a]">4.9</span>
                          <span className="text-[#64748b]">· {product.distanceKm} km</span>
                        </div>
                      </div>
                    </Link>

                    <div className="px-3 pb-3 pt-1 space-y-2">
                      <div>
                        <p className="text-[15px] font-extrabold text-[#00629b] leading-none">
                          {formatRupiah(product.pricePerKgIdr)}
                          <span className="text-[11px] font-semibold text-[#64748b]">
                            /kg
                          </span>
                        </p>
                        <p className="text-[10px] text-[#64748b] mt-0.5">
                          Stok {product.stockAvailableKg} kg · Min. 1 kg
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          addToB2CCart(product, 1);
                          toast.success(`${product.name} (+1 kg) ditambahkan ke keranjang`);
                        }}
                        className="w-full py-1.5 rounded-lg bg-[#00629b] hover:bg-[#005282] text-white text-[12px] font-semibold flex items-center justify-center gap-1 transition active:scale-[0.98]"
                      >
                        <Plus className="size-3.5" />
                        <span>
                          {inCart ? `Tambah (${inCart.quantityKg} kg)` : 'Tambah'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Cart Summary CTA (above Bottom Navbar) */}
      {b2cCart.length > 0 && (
        <div className="fixed bottom-[86px] left-1/2 -translate-x-1/2 w-full max-w-[390px] px-5 z-30">
          <button
            type="button"
            onClick={() => router.push('/b2c/checkout')}
            className="w-full h-13 rounded-2xl bg-[#00629b] hover:bg-[#005282] text-white px-4 flex items-center justify-between shadow-lg transition"
          >
            <span className="text-[14px] font-bold">
              {totalCartKg} kg · {formatRupiah(totalCartIdr)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
              Lanjut Pesan
              <ArrowRight className="size-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
