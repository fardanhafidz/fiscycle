'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowRight,
  ChevronLeft,
  Heart,
  Plus,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { toast } from 'sonner';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useMitraStore } from '@/store/useMitraStore';
import { formatRupiah } from '@/lib/format';

export default function B2CFarmDetailPage() {
  const params = useParams<{ farmId: string }>();
  const router = useRouter();
  const retailCatalog = useB2BCartStore((s) => s.retailCatalog);
  const b2cCart = useB2BCartStore((s) => s.b2cCart);
  const addToB2CCart = useB2BCartStore((s) => s.addToB2CCart);
  const farm = useMitraStore((s) => s.farm);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  const rawFarmId = params?.farmId ? decodeURIComponent(params.farmId) : '';
  const matchingProducts = retailCatalog.filter(
    (p) => !rawFarmId || p.farmName === rawFarmId || rawFarmId === farm.id
  );
  const displayProducts = matchingProducts.length > 0 ? matchingProducts : retailCatalog;

  const meta = {
    name: displayProducts[0]?.farmName || farm.name || 'Tambak Mitra Fiscycle',
    locationLine: farm.city
      ? `${farm.city}, ${farm.province || 'Indonesia'} · Panen Segar Terjadwal`
      : 'Terverifikasi Telemetri IoT Fiscycle',
    coverImage: displayProducts[0]?.imageUrl || '/images/pond-4.jpg',
  };

  const totalCartKg = b2cCart.reduce((sum, item) => sum + item.quantityKg, 0);
  const totalCartIdr = b2cCart.reduce(
    (sum, item) => sum + item.quantityKg * item.product.pricePerKgIdr,
    0
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-36">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-5 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="size-10 rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a]"
          aria-label="Kembali"
        >
          <ChevronLeft className="size-5" />
        </button>
        <h1 className="text-[16px] font-semibold text-[#0f172a]">
          Detail Tambak
        </h1>
        <div className="size-10" />
      </header>

      <div className="px-5 pt-4 space-y-5">
        {/* Farm Overview Card (Figma 437:4794) */}
        <div className="space-y-3">
          <div className="relative h-36 w-full rounded-xl overflow-hidden border border-[#e8eef3]">
            <Image
              src={meta.coverImage}
              alt={meta.name}
              fill
              className="object-cover"
            />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[24px] font-bold text-[#0f172a] leading-tight">
              {meta.name}
            </h2>
            <p className="text-[13px] font-medium text-[#64748b]">
              {meta.locationLine}
            </p>
            <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0d9488]">
              <ShieldCheck className="size-4" />
              <span>Kualitas air terverifikasi IoT Fiscycle</span>
            </div>
          </div>
        </div>

        {/* Ikan Tersedia Hari Ini (Figma 437:4804) */}
        <section className="space-y-3">
          <h3 className="text-[18px] font-bold text-[#0f172a]">
            Ikan Tersedia Hari Ini
          </h3>

          <div className="grid grid-cols-2 gap-3">
            {retailCatalog.map((product) => {
              const isFav = !!favorites[product.id];
              return (
                <div
                  key={product.id}
                  className="bg-white border border-[#e8eef3] rounded-2xl overflow-hidden shadow-xs flex flex-col justify-between"
                >
                  <Link href={`/b2c/products/${product.id}`} className="block">
                    <div className="relative h-32 w-full">
                      <Image
                        src={product.imageUrl}
                        alt={product.name}
                        fill
                        className="object-cover"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setFavorites((prev) => ({
                            ...prev,
                            [product.id]: !prev[product.id],
                          }));
                        }}
                        className="absolute top-2 right-2 size-7 rounded-full bg-white flex items-center justify-center shadow-xs"
                        aria-label="Favorit"
                      >
                        <Heart
                          className={`size-3.5 ${
                            isFav
                              ? 'fill-rose-500 text-rose-500'
                              : 'text-[#64748b]'
                          }`}
                        />
                      </button>
                      <span className="absolute bottom-2 left-2 rounded-sm bg-[#0d9488] px-1.5 py-0.5 text-[10px] font-medium text-white">
                        Panen Pagi Ini
                      </span>
                    </div>

                    <div className="p-3 pb-1 space-y-1">
                      <p className="text-[13.5px] font-bold text-[#0f172a] leading-snug line-clamp-2">
                        {product.name}
                      </p>
                      <div className="flex items-center gap-1 text-[10.5px]">
                        <Star className="size-3 fill-amber-400 text-amber-400" />
                        <span className="font-bold text-[#0f172a]">4.9</span>
                        <span className="text-[#64748b]">(128 ulasan)</span>
                      </div>
                    </div>
                  </Link>

                  <div className="p-3 pt-2 space-y-2">
                    <div>
                      <p className="text-[16px] font-bold text-[#00629b] leading-none">
                        {formatRupiah(product.pricePerKgIdr)}
                        <span className="text-[11px] font-semibold text-[#64748b]">
                          /kg
                        </span>
                      </p>
                      <p className="text-[10px] text-[#64748b] mt-1">
                        Min. order 1 kg
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        addToB2CCart(product, 1);
                        toast.success(`${product.name} ditambahkan ke keranjang`);
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#00629b] hover:bg-[#005282] text-white text-[12px] font-semibold flex items-center justify-center gap-1 transition"
                    >
                      <Plus className="size-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Cart Bar */}
      {b2cCart.length > 0 && (
        <div className="fixed bottom-[86px] left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-5 py-3 z-30">
          <button
            type="button"
            onClick={() => router.push('/b2c/checkout')}
            className="w-full h-14 rounded-2xl bg-[#00629b] hover:bg-[#005282] text-white px-5 flex items-center justify-between shadow-md"
          >
            <span className="text-[15px] font-bold">
              {totalCartKg} kg · {formatRupiah(totalCartIdr)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[14px] font-semibold">
              Lanjut Pesan
              <ArrowRight className="size-4" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
