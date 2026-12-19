'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  Fish,
  Leaf,
  MapPin,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import {
  B2C_BUYER_AVATAR,
  getB2CFarmImage,
  getB2CProductImage,
  getFirstName,
} from '@/lib/b2cImages';
import { formatRupiah } from '@/lib/format';

interface FarmSummary {
  id: string;
  name: string;
  cityLabel: string;
  distanceKm: number;
  minPriceIdr: number;
  speciesSummary: string;
  imageUrl: string;
}

export default function B2CMarketplacePage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const retailCatalog = useB2BCartStore((s) => s.retailCatalog);
  const farm = useMitraStore((s) => s.farm);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);

  const [searchQuery, setSearchQuery] = useState('');
  const [showAllProducts, setShowAllProducts] = useState(false);

  const userId = currentUser?.id ?? '';
  const wallet = userId ? getWalletByUserId(userId) : undefined;
  const balancePoints = wallet?.balancePoints ?? 0;

  const firstName = getFirstName(currentUser?.name);
  const userAddress = currentUser?.address || 'Surabaya';

  const farms = useMemo<FarmSummary[]>(() => {
    const grouped = new Map<
      string,
      {
        id: string;
        name: string;
        distanceKm: number;
        minPriceIdr: number;
        species: Set<string>;
      }
    >();

    for (const p of retailCatalog) {
      const farmName = p.farmName || farm.name || 'Tambak Mitra Fiscycle';
      const id = encodeURIComponent(farmName);
      const existing = grouped.get(id);
      if (existing) {
        existing.minPriceIdr = Math.min(existing.minPriceIdr, p.pricePerKgIdr);
        existing.distanceKm = Math.min(existing.distanceKm, p.distanceKm);
        existing.species.add(p.species);
      } else {
        grouped.set(id, {
          id,
          name: farmName,
          distanceKm: p.distanceKm,
          minPriceIdr: p.pricePerKgIdr,
          species: new Set([p.species]),
        });
      }
    }

    return Array.from(grouped.values()).map((entry, idx) => {
      const parts = entry.name.split('·').map((s) => s.trim());
      return {
        id: entry.id,
        name: parts[0] || entry.name,
        cityLabel: parts[1] || farm.city || 'Jawa Timur',
        distanceKm: entry.distanceKm,
        minPriceIdr: entry.minPriceIdr,
        speciesSummary: Array.from(entry.species).join(', '),
        imageUrl: getB2CFarmImage(idx),
      };
    });
  }, [retailCatalog, farm]);

  const query = searchQuery.trim().toLowerCase();
  const isFiltering = query.length > 0 || showAllProducts;

  const matchedProducts = useMemo(() => {
    if (!query) return retailCatalog;
    return retailCatalog.filter(
      (p) =>
        p.name.toLowerCase().includes(query) ||
        p.species.toLowerCase().includes(query) ||
        p.farmName.toLowerCase().includes(query)
    );
  }, [retailCatalog, query]);

  const heroFarm = farms[0] ?? null;
  const secondaryFarms = farms.slice(1);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-[20px]">
      {/* Top Header Bar (Figma 437:4721) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-[20px] pt-[14px] pb-[14px]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-[4px] min-w-0">
            <h1 className="text-[26px] font-bold leading-[32px] text-[#0f172a] tracking-[-0.01em] truncate">
              Halo, {firstName}
            </h1>
            <div className="flex items-center gap-[5px] min-w-0">
              <MapPin
                className="size-[14px] text-[#64748b] shrink-0"
                strokeWidth={1.8}
              />
              <p className="text-[13px] font-medium leading-[18px] text-[#64748b] truncate">
                {userAddress}
              </p>
            </div>
          </div>

          <Link
            href="/b2c/profile"
            aria-label="Profil Pembeli"
            className="size-[36px] rounded-full overflow-hidden shrink-0 border border-[#e8eef3] bg-[#eff6ff]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={B2C_BUYER_AVATAR}
              alt={currentUser?.name || 'Profil'}
              className="size-full object-cover"
            />
          </Link>
        </div>
      </header>

      {/* Main Content (Figma 437:4732) */}
      <div className="px-[20px] pt-[16px] pb-[20px] flex flex-col gap-[14px]">
        {/* Eco-Points Balance Card (Figma 437:4733) */}
        <section className="bg-[#ecfdf5] border border-[#69caaa] rounded-[16px] px-[18px] py-[16px] flex items-center justify-between gap-3">
          <div className="flex flex-col gap-[4px] min-w-0">
            <p className="text-[13px] font-semibold leading-[18px] text-[#0d9488]">
              Saldo Eco-Points
            </p>
            <div className="flex items-baseline gap-[6px] whitespace-nowrap">
              <span className="text-[34px] font-extrabold leading-[38px] text-[#0f172a] tabular-nums">
                {balancePoints.toLocaleString('id-ID')}
              </span>
              <span className="text-[15px] font-semibold leading-[24px] text-[#0d9488]">
                Eco-Points
              </span>
            </div>
          </div>

          <Link
            href="/b2c/waste"
            className="bg-[#0d9488] hover:bg-[#0f766e] rounded-[12px] px-[14px] py-[10px] flex items-center gap-[6px] text-white text-[13px] font-semibold leading-[18px] shrink-0 transition-colors"
          >
            <Leaf className="size-[16px]" strokeWidth={2} />
            <span>Tambah</span>
          </Link>
        </section>

        {/* Search Bar (Figma 437:4744) */}
        <div className="bg-white border border-[#e8eef3] rounded-[14px] px-[14px] py-[12px] flex items-center gap-[12px] focus-within:border-[#00629b] transition-colors">
          <Search
            className="size-[20px] text-[#64748b] shrink-0"
            strokeWidth={1.8}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari ikan atau tambak..."
            className="w-full bg-transparent text-[15px] leading-[20px] text-[#0f172a] placeholder:text-[#64748b] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="text-[#64748b] hover:text-[#0f172a] shrink-0"
            >
              <X className="size-[16px]" />
            </button>
          )}
        </div>

        {/* Section Header (Figma 437:4750) */}
        <section className="flex flex-col gap-[12px]">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[20px] font-bold leading-[26px] text-[#0f172a]">
              {isFiltering ? 'Hasil Katalog Ikan' : 'Tambak Terdekat'}
            </h2>
            <button
              type="button"
              onClick={() => {
                if (query) {
                  setSearchQuery('');
                  setShowAllProducts(false);
                } else {
                  setShowAllProducts((v) => !v);
                }
              }}
              className="text-[14px] font-semibold leading-[20px] text-[#00629b] shrink-0 cursor-pointer"
            >
              {isFiltering ? 'Tutup' : 'Lihat semua'}
            </button>
          </div>

          {!isFiltering ? (
            <>
              {/* Hero Farm Card (Figma 437:4753) */}
              {heroFarm ? (
                <Link
                  href={`/b2c/farms/${heroFarm.id}`}
                  className="bg-white border border-[#e8eef3] rounded-[16px] p-[12px] flex flex-col gap-[10px] hover:border-[#00629b]/40 transition-colors"
                >
                  <div className="h-[134px] w-full rounded-[12px] overflow-hidden bg-[#ebf5fa]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={heroFarm.imageUrl}
                      alt={heroFarm.name}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="flex flex-col gap-[4px]">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-[18px] font-bold leading-[24px] text-[#0f172a] truncate">
                        {heroFarm.name}
                      </h3>
                      <span className="text-[14px] font-semibold leading-[20px] text-[#00629b] shrink-0 tabular-nums">
                        {heroFarm.distanceKm.toString().replace('.', ',')} km
                      </span>
                    </div>
                    <p className="text-[13px] font-medium leading-[18px] text-[#64748b]">
                      {heroFarm.speciesSummary} · Mulai{' '}
                      {formatRupiah(heroFarm.minPriceIdr)}/kg
                    </p>
                    <div className="flex items-center gap-[5px] pt-[1px]">
                      <ShieldCheck
                        className="size-[14px] text-[#0d9488] shrink-0"
                        strokeWidth={2}
                      />
                      <span className="text-[12px] font-semibold leading-[16px] text-[#0d9488]">
                        Terverifikasi IoT Fiscycle
                      </span>
                    </div>
                  </div>
                </Link>
              ) : (
                <div className="bg-white border border-[#e8eef3] rounded-[16px] p-6 text-center space-y-2">
                  <Fish className="size-8 text-[#94a3b8] mx-auto" />
                  <p className="text-[15px] font-bold text-[#0f172a]">
                    Belum ada katalog tambak aktif
                  </p>
                  <p className="text-[13px] text-[#64748b]">
                    Produk ikan segar akan tampil otomatis setelah data tambak tersedia.
                  </p>
                </div>
              )}

              {/* Compact Secondary Farm Rows (Figma 437:4765 / 437:4773) */}
              {secondaryFarms.map((item) => (
                <Link
                  key={item.id}
                  href={`/b2c/farms/${item.id}`}
                  className="bg-white border border-[#e8eef3] rounded-[14px] px-[12px] py-[10px] flex items-center gap-[12px] hover:border-[#00629b]/40 transition-colors"
                >
                  <div className="size-[62px] rounded-[10px] overflow-hidden shrink-0 bg-[#ebf5fa]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-[3px]">
                    <p className="text-[16px] font-bold leading-[21px] text-[#0f172a] truncate">
                      {item.name}
                    </p>
                    <p className="text-[13px] font-medium leading-[18px] text-[#00629b] truncate">
                      {item.cityLabel} ·{' '}
                      {item.distanceKm.toString().replace('.', ',')} km
                    </p>
                    <p className="text-[12px] font-medium leading-[17px] text-[#64748b] truncate">
                      {item.speciesSummary} · Mulai{' '}
                      {formatRupiah(item.minPriceIdr)}/kg
                    </p>
                  </div>
                  <ChevronRight className="size-[18px] text-[#94a3b8] shrink-0" />
                </Link>
              ))}
            </>
          ) : matchedProducts.length === 0 ? (
            <div className="bg-white border border-[#e8eef3] rounded-[16px] p-6 text-center space-y-2">
              <Fish className="size-8 text-[#94a3b8] mx-auto" />
              <p className="text-[15px] font-bold text-[#0f172a]">
                Ikan tidak ditemukan
              </p>
              <p className="text-[13px] text-[#64748b]">
                Coba kata kunci lain seperti Nila, Bandeng, atau Lele.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-[10px]">
              {matchedProducts.map((product) => (
                <Link
                  key={product.id}
                  href={`/b2c/products/${product.id}`}
                  className="bg-white border border-[#e8eef3] rounded-[14px] px-[12px] py-[10px] flex items-center gap-[12px] hover:border-[#00629b]/40 transition-colors"
                >
                  <div className="size-[62px] rounded-[10px] overflow-hidden shrink-0 bg-[#ebf5fa]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getB2CProductImage(product.species, product.imageUrl)}
                      alt={product.name}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-[3px]">
                    <p className="text-[15px] font-bold leading-[20px] text-[#0f172a] truncate">
                      {product.name}
                    </p>
                    <p className="text-[13px] font-semibold leading-[18px] text-[#00629b] tabular-nums">
                      {formatRupiah(product.pricePerKgIdr)}/kg
                    </p>
                    <p className="text-[12px] font-medium leading-[16px] text-[#64748b] truncate">
                      {product.farmName} · Stok {product.stockAvailableKg} kg
                    </p>
                  </div>
                  <ChevronRight className="size-[18px] text-[#94a3b8] shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
