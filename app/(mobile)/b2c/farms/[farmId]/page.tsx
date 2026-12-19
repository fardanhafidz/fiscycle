'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useMitraStore } from '@/store/useMitraStore';
import { getB2CFarmImage, getB2CProductImage } from '@/lib/b2cImages';
import { formatRupiah } from '@/lib/format';

const FAV_STORAGE_KEY = 'fiscycle_b2c_favs';

function loadInitialFavs(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(FAV_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export default function B2CFarmDetailPage() {
  const params = useParams<{ farmId: string }>();
  const router = useRouter();
  const retailCatalog = useB2BCartStore((s) => s.retailCatalog);
  const b2cCart = useB2BCartStore((s) => s.b2cCart);
  const addToB2CCart = useB2BCartStore((s) => s.addToB2CCart);
  const farm = useMitraStore((s) => s.farm);
  const [favorites, setFavorites] = useState<Record<string, boolean>>(loadInitialFavs);

  const rawFarmId = params?.farmId ? decodeURIComponent(params.farmId) : '';
  const matchingProducts = retailCatalog.filter(
    (p) => !rawFarmId || p.farmName === rawFarmId || rawFarmId === farm.id
  );
  const displayProducts = matchingProducts.length > 0 ? matchingProducts : retailCatalog;

  const fullFarmName = displayProducts[0]?.farmName || farm.name || 'Tambak Mitra Fiscycle';
  const nameParts = fullFarmName.split('·').map((s) => s.trim());
  const farmTitle = nameParts[0] || fullFarmName;
  const farmCity = nameParts[1] || farm.city || 'Jawa Timur';
  const distanceKm = displayProducts[0]?.distanceKm ?? 0;
  const coverImage = getB2CFarmImage(0);

  const totalCartKg = b2cCart.reduce((sum, item) => sum + item.quantityKg, 0);
  const totalCartIdr = b2cCart.reduce(
    (sum, item) => sum + item.quantityKg * item.product.pricePerKgIdr,
    0
  );

  const toggleFavorite = (e: React.MouseEvent, productId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setFavorites((prev) => {
      const next = { ...prev, [productId]: !prev[productId] };
      try {
        window.localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  return (
    <div
      className={`min-h-screen bg-[#f8fafc] text-[#0f172a] ${
        b2cCart.length > 0 ? 'pb-[112px]' : 'pb-[28px]'
      }`}
    >
      {/* Top Header Bar (Figma 437:4786) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-[24px] py-[12px] flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Kembali"
          className="size-[40px] rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a] cursor-pointer"
        >
          <ChevronLeft className="size-[20px]" />
        </button>
        <h1 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Detail Tambak
        </h1>
        <div className="size-[40px]" />
      </header>

      <div className="px-[24px] pt-[16px] flex flex-col gap-[16px]">
        {/* Farm Overview Card (Figma 437:4794) */}
        <section className="flex flex-col gap-[12px]">
          <div className="h-[144px] w-full rounded-[12px] overflow-hidden bg-[#ebf5fa]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverImage}
              alt={farmTitle}
              className="size-full object-cover"
            />
          </div>

          <div className="flex flex-col gap-[6px]">
            <h2 className="text-[24px] font-bold leading-[30px] text-[#0f172a]">
              {farmTitle}
            </h2>
            <p className="text-[13px] font-medium leading-[18px] text-[#64748b]">
              {farmCity}
              {distanceKm > 0
                ? ` · ${distanceKm.toString().replace('.', ',')} km`
                : ''}{' '}
              · Panen terjadwal
            </p>
            <div className="flex items-center gap-[6px]">
              <ShieldCheck
                className="size-[16px] text-[#0d9488] shrink-0"
                strokeWidth={2}
              />
              <span className="text-[13px] font-semibold leading-[18px] text-[#0d9488]">
                Kualitas air terverifikasi IoT Fiscycle
              </span>
            </div>
          </div>
        </section>

        {/* Ikan Tersedia Hari Ini (Figma 437:4804) */}
        <section className="flex flex-col gap-[16px]">
          <h3 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
            Ikan Tersedia Hari Ini
          </h3>

          <div className="grid grid-cols-2 gap-[12px]">
            {displayProducts.map((product) => {
              const isFav = Boolean(favorites[product.id]);
              const badgeText = product.harvestedLabel.split('·')[0]?.trim() || 'Panen Segar';

              return (
                <article
                  key={product.id}
                  className="bg-white border border-[#e8eef3] rounded-[16px] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col justify-between"
                >
                  <Link href={`/b2c/products/${product.id}`} className="block">
                    <div className="relative h-[128px] w-full bg-[#ebf5fa]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getB2CProductImage(product.species, product.imageUrl)}
                        alt={product.name}
                        className="size-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => toggleFavorite(e, product.id)}
                        aria-label="Favorit"
                        className="absolute top-[8px] right-[8px] size-[28px] rounded-full bg-white/95 flex items-center justify-center shadow-xs cursor-pointer"
                      >
                        <Heart
                          className={`size-[14px] ${
                            isFav
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-[#64748b]'
                          }`}
                        />
                      </button>
                      <span className="absolute bottom-[8px] left-[8px] bg-[#0d9488] rounded-[4px] px-[6px] py-[2px] text-[10px] font-medium leading-[15px] text-white max-w-[calc(100%-16px)] truncate">
                        {badgeText}
                      </span>
                    </div>

                    <div className="px-[12px] pt-[12px] pb-[4px] flex flex-col gap-[3px]">
                      <h4 className="text-[14px] font-bold leading-[20px] text-[#0f172a] line-clamp-2 min-h-[40px]">
                        {product.name}
                      </h4>
                      <p className="text-[10.5px] font-medium leading-[14px] text-[#64748b] truncate">
                        Stok {product.stockAvailableKg} kg · {product.sizeGradeLabel}
                      </p>
                    </div>
                  </Link>

                  <div className="px-[12px] pb-[12px] pt-[6px] flex flex-col">
                    <div className="flex items-baseline gap-[3px] whitespace-nowrap">
                      <span className="text-[16px] font-bold leading-[24px] text-[#00629b] tabular-nums">
                        {formatRupiah(product.pricePerKgIdr)}
                      </span>
                      <span className="text-[11px] font-semibold leading-[14px] text-[#64748b]">
                        /kg
                      </span>
                    </div>
                    <p className="text-[10px] leading-[15px] text-[#64748b] pb-[8px]">
                      Min. order 1 kg
                    </p>
                    <button
                      type="button"
                      disabled={product.stockAvailableKg <= 0}
                      onClick={() => {
                        addToB2CCart(product, 1);
                        toast.success(`${product.name} ditambahkan ke keranjang`);
                      }}
                      className="w-full py-[6px] rounded-[8px] bg-[#00629b] hover:bg-[#005282] disabled:opacity-50 text-white text-[12px] font-semibold leading-[16px] flex items-center justify-center gap-[4px] cursor-pointer transition-colors"
                    >
                      <Plus className="size-[12px]" strokeWidth={2.5} />
                      <span>
                        {product.stockAvailableKg > 0 ? 'Tambah' : 'Habis'}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Cart Bar (Figma 437:4932) */}
      {b2cCart.length > 0 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-[24px] pt-[12px] pb-[22px] z-30">
          <button
            type="button"
            onClick={() => router.push('/b2c/checkout')}
            className="w-full h-[56px] rounded-[16px] bg-[#00629b] hover:bg-[#005282] px-[20px] flex items-center justify-between text-white cursor-pointer transition-colors"
          >
            <span className="text-[15px] font-bold leading-[20px] tabular-nums">
              {totalCartKg} kg · {formatRupiah(totalCartIdr)}
            </span>
            <span className="flex items-center gap-[6px] text-[14px] font-semibold leading-[20px]">
              <span>Lanjut Pesan</span>
              <ChevronRight className="size-[16px]" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
