'use client';

import React, { useState } from 'react';
import Image from 'next/image';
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
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="text-[16px] font-bold text-[#0f172a]">
          Produk tidak ditemukan
        </p>
        <button
          type="button"
          onClick={() => router.push('/b2c/marketplace')}
          className="px-4 py-2 rounded-xl bg-[#00629b] text-white text-[13px] font-semibold"
        >
          Kembali ke Pasar
        </button>
      </div>
    );
  }

  const handleOrder = () => {
    addToB2CCart(product, qtyKg);
    toast.success(`${product.name} (${qtyKg} kg) masuk ringkasan pesanan`);
    router.push('/b2c/checkout');
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-28">
      {/* Top Header Bar (Figma 437:4943) */}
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
          Detail Produk
        </h1>
        <button
          type="button"
          onClick={async () => {
            try {
              if (typeof window !== 'undefined' && navigator.clipboard) {
                await navigator.clipboard.writeText(window.location.href);
              }
              toast.success('Tautan ketertelusuran produk disalin');
            } catch {
              toast.info('Salin URL browser untuk membagikan produk ini');
            }
          }}
          className="size-10 rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a]"
          aria-label="Bagikan"
        >
          <Share2 className="size-4" />
        </button>
      </header>

      <div className="px-5 pt-4 space-y-4">
        {/* Product Overview Card */}
        <div className="space-y-3.5">
          <div className="relative h-52 w-full rounded-xl overflow-hidden border border-[#e8eef3]">
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              className="object-cover"
            />
          </div>

          <div className="px-1 space-y-2">
            <h2 className="text-[24px] font-bold text-[#0f172a] leading-tight">
              {product.name}
            </h2>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[30px] font-extrabold text-[#00629b] leading-none">
                {formatRupiah(product.pricePerKgIdr)}
              </span>
              <span className="text-[16px] font-medium text-[#64748b]">
                / kg
              </span>
            </div>
            <p className="text-[14px] text-[#64748b] leading-relaxed">
              Dipanen segar dari tambak mitra Fiscycle dengan pakan maggot BSF sirkular. Ukuran {product.sizeGradeLabel}, bersih, dan siap olah.
            </p>
          </div>
        </div>

        {/* Ketertelusuran Card (Figma 437:4961) */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
          <h3 className="text-[18px] font-bold text-[#0f172a]">
            Ketertelusuran
          </h3>

          <div className="flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-[#eff6ff] flex items-center justify-center text-[#00629b] shrink-0">
              <MapPin className="size-5" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-[#64748b]">
                Asal Tambak
              </p>
              <p className="text-[15px] font-semibold text-[#0f172a]">
                {product.farmName} ({product.distanceKm} km)
              </p>
            </div>
          </div>

          <div className="h-px bg-[#f4f7fa]" />

          <div className="flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-[#eff6ff] flex items-center justify-center text-[#00629b] shrink-0">
              <Clock className="size-5" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-[#64748b]">
                Waktu Panen
              </p>
              <p className="text-[15px] font-semibold text-[#0f172a]">
                {product.harvestedLabel}
              </p>
            </div>
          </div>

          <div className="h-px bg-[#f4f7fa]" />

          <div className="flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-[#ecfdf5] flex items-center justify-center text-[#0d9488] shrink-0">
              <ShieldCheck className="size-5" />
            </div>
            <div>
              <p className="text-[13px] font-medium text-[#64748b]">
                Kualitas Air &amp; Pakan
              </p>
              <p className="text-[15px] font-semibold text-[#0d9488]">
                Terverifikasi IoT Fiscycle
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fixed Bottom Action Bar (Figma 437:4989) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-5 pt-3 pb-6 flex items-center gap-3 z-30">
        <div className="h-14 w-32 rounded-2xl bg-[#f8fafc] border border-[#e8eef3] px-3.5 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={() => setQtyKg((q) => Math.max(1, q - 1))}
            className="size-7 flex items-center justify-center text-[#0f172a]"
            aria-label="Kurangi berat"
          >
            <Minus className="size-4" />
          </button>
          <span className="text-[15px] font-bold text-[#0f172a]">
            {qtyKg} kg
          </span>
          <button
            type="button"
            onClick={() =>
              setQtyKg((q) => Math.min(product.stockAvailableKg, q + 1))
            }
            className="size-7 flex items-center justify-center text-[#0f172a]"
            aria-label="Tambah berat"
          >
            <Plus className="size-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleOrder}
          className="flex-1 h-14 rounded-2xl bg-[#00629b] hover:bg-[#005282] text-white text-[16px] font-bold transition active:scale-[0.99]"
        >
          Lanjut Pesan
        </button>
      </div>
    </div>
  );
}
