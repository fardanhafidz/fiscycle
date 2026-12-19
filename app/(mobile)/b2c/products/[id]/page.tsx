'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Clock,
  MapPin,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { getB2CProductImage } from '@/lib/b2cImages';
import { formatRupiah } from '@/lib/format';

export default function B2CProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const retailCatalog = useB2BCartStore((s) => s.retailCatalog);
  const addToB2CCart = useB2BCartStore((s) => s.addToB2CCart);

  const product = retailCatalog.find((p) => p.id === params?.id);
  const [qtyKg, setQtyKg] = useState(1);

  if (!product) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-6 text-center gap-3">
        <p className="text-[16px] font-bold text-[#0f172a]">
          Produk tidak ditemukan
        </p>
        <button
          type="button"
          onClick={() => router.push('/b2c/marketplace')}
          className="px-5 py-2.5 rounded-[12px] bg-[#00629b] text-white text-[13px] font-semibold cursor-pointer"
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  const maxQty = Math.max(1, product.stockAvailableKg);

  const handleOrder = () => {
    addToB2CCart(product, qtyKg);
    toast.success(`${product.name} (${qtyKg} kg) masuk ringkasan pesanan`);
    router.push('/b2c/checkout');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-[112px]">
      {/* Top Header Bar (Figma 437:4943) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-[20px] py-[12px] flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Kembali"
          className="size-[40px] rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a] cursor-pointer"
        >
          <ChevronLeft className="size-[20px]" />
        </button>
        <h1 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Detail Produk
        </h1>
        <button
          type="button"
          onClick={async () => {
            try {
              if (typeof navigator !== 'undefined' && navigator.share) {
                await navigator.share({
                  title: product.name,
                  url: window.location.href,
                });
                return;
              }
              if (typeof navigator !== 'undefined' && navigator.clipboard) {
                await navigator.clipboard.writeText(window.location.href);
              }
              toast.success('Tautan produk disalin');
            } catch {
              toast.info('Salin URL browser untuk membagikan produk ini');
            }
          }}
          aria-label="Bagikan"
          className="size-[40px] rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a] cursor-pointer"
        >
          <Share2 className="size-[18px]" />
        </button>
      </header>

      <div className="px-[20px] pt-[16px] flex flex-col gap-[14px]">
        {/* Product Overview (Figma 437:4953) */}
        <section className="flex flex-col gap-[14px]">
          <div className="h-[196px] w-full rounded-[12px] overflow-hidden bg-[#ebf5fa]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getB2CProductImage(product.species, product.imageUrl)}
              alt={product.name}
              className="size-full object-cover"
            />
          </div>

          <div className="px-[4px] flex flex-col gap-[8px]">
            <h2 className="text-[24px] font-bold leading-[30px] text-[#0f172a]">
              {product.name}
            </h2>
            <div className="flex items-baseline gap-[6px]">
              <span className="text-[30px] font-extrabold leading-[34px] text-[#00629b] tabular-nums">
                {formatRupiah(product.pricePerKgIdr)}
              </span>
              <span className="text-[16px] font-medium leading-[24px] text-[#64748b]">
                / kg
              </span>
            </div>
            <p className="text-[14px] leading-[21px] text-[#64748b]">
              Dipanen segar dari tambak mitra Fiscycle. Ukuran{' '}
              {product.sizeGradeLabel}, stok tersedia {product.stockAvailableKg}{' '}
              kg, bersih dan siap olah.
            </p>
          </div>
        </section>

        {/* Ketertelusuran Card (Figma 437:4961) */}
        <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[16px] flex flex-col gap-[12px]">
          <h3 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
            Ketertelusuran
          </h3>

          <div className="flex items-center gap-[14px]">
            <div className="size-[42px] rounded-[12px] bg-[#eff6ff] flex items-center justify-center text-[#00629b] shrink-0">
              <MapPin className="size-[20px]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium leading-[18px] text-[#64748b]">
                Asal Tambak
              </p>
              <p className="text-[15px] font-semibold leading-[22px] text-[#0f172a] truncate">
                {product.farmName}
              </p>
            </div>
          </div>

          <div className="h-px bg-[#f4f7fa]" />

          <div className="flex items-center gap-[14px]">
            <div className="size-[42px] rounded-[12px] bg-[#eff6ff] flex items-center justify-center text-[#00629b] shrink-0">
              <Clock className="size-[20px]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium leading-[18px] text-[#64748b]">
                Waktu Panen
              </p>
              <p className="text-[15px] font-semibold leading-[22px] text-[#0f172a] truncate">
                {product.harvestedLabel}
              </p>
            </div>
          </div>

          <div className="h-px bg-[#f4f7fa]" />

          <div className="flex items-center gap-[14px]">
            <div className="size-[42px] rounded-[12px] bg-[#ecfdf5] flex items-center justify-center text-[#0d9488] shrink-0">
              <ShieldCheck className="size-[20px]" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-medium leading-[18px] text-[#64748b]">
                Kualitas Air
              </p>
              <p className="text-[15px] font-semibold leading-[22px] text-[#0d9488]">
                Terverifikasi IoT Fiscycle
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Action Bar (Figma 437:4989) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-[24px] pt-[16px] pb-[24px] flex items-center gap-[12px] z-30">
        <div className="w-[116px] h-[56px] rounded-[16px] bg-[#f8fafc] border border-[#e8eef3] px-[14px] flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setQtyKg((q) => Math.max(1, q - 1))}
            aria-label="Kurangi berat"
            className="text-[#0f172a] cursor-pointer"
          >
            <Minus className="size-[16px]" />
          </button>
          <span className="text-[15px] font-bold leading-[20px] text-[#0f172a] tabular-nums">
            {qtyKg} kg
          </span>
          <button
            type="button"
            onClick={() => setQtyKg((q) => Math.min(maxQty, q + 1))}
            aria-label="Tambah berat"
            className="text-[#0f172a] cursor-pointer"
          >
            <Plus className="size-[16px]" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleOrder}
          disabled={product.stockAvailableKg <= 0}
          className="flex-1 h-[56px] rounded-[16px] bg-[#00629b] hover:bg-[#005282] disabled:opacity-50 text-white text-[16px] font-bold leading-[22px] cursor-pointer transition-colors"
        >
          Lanjut Pesan
        </button>
      </div>
    </div>
  );
}
