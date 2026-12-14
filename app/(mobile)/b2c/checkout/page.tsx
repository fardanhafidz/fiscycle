'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Home,
  MapPin,
  Minus,
  Plus,
  Recycle,
  Store,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatPoints, formatRupiah } from '@/lib/format';

export default function B2CCheckoutPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const b2cCart = useB2BCartStore((s) => s.b2cCart);
  const b2cFulfilment = useB2BCartStore((s) => s.b2cFulfilment);
  const b2cEstimatedWasteKg = useB2BCartStore((s) => s.b2cEstimatedWasteKg);
  const b2cRedeemPoints = useB2BCartStore((s) => s.b2cRedeemPoints);
  const updateB2CCartQty = useB2BCartStore((s) => s.updateB2CCartQty);
  const removeFromB2CCart = useB2BCartStore((s) => s.removeFromB2CCart);
  const setB2CFulfilment = useB2BCartStore((s) => s.setB2CFulfilment);
  const setB2CEstimatedWasteKg = useB2BCartStore(
    (s) => s.setB2CEstimatedWasteKg
  );
  const setB2CRedeemPoints = useB2BCartStore((s) => s.setB2CRedeemPoints);
  const computeB2CCheckoutTotals = useB2BCartStore(
    (s) => s.computeB2CCheckoutTotals
  );
  const submitB2COrder = useB2BCartStore((s) => s.submitB2COrder);

  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);
  const submitWaste = useWastePointStore((s) => s.submitWaste);

  const [buyerAddress, setBuyerAddress] = useState(currentUser?.address || '');
  const [submitting, setSubmitting] = useState(false);

  const user = currentUser ?? {
    id: '',
    name: 'Pelanggan B2C',
    email: '',
    phone: '',
    organizationName: 'Rumah Tangga',
    avatarInitials: 'PB',
    role: 'b2c' as const,
  };

  const wallet = user.id ? getWalletByUserId(user.id) : undefined;
  const balancePoints = wallet?.balancePoints ?? 0;
  const totals = computeB2CCheckoutTotals(balancePoints);
  const totalKg = b2cCart.reduce((sum, item) => sum + item.quantityKg, 0);

  const handlePlaceOrder = async () => {
    if (b2cCart.length === 0 || submitting) return;
    if (!user.id) {
      toast.error('Sesi akun tidak ditemukan.');
      return;
    }
    const targetAddr =
      b2cFulfilment === 'Ambil di Depot'
        ? 'Depot Fiscycle (Ambil Sendiri)'
        : buyerAddress.trim();
    if (!targetAddr) {
      toast.error('Masukkan alamat pengiriman terlebih dahulu');
      return;
    }

    setSubmitting(true);
    try {
      const order = await submitB2COrder(user, balancePoints, targetAddr);

      if (
        b2cFulfilment === 'Antar + Jemput Sampah' &&
        b2cEstimatedWasteKg > 0
      ) {
        const todayIso = new Date().toISOString().slice(0, 10);
        await submitWaste({
          contributorUserId: user.id,
          contributorName: user.name,
          contributorRole: 'b2c',
          category: 'sisa_dapur',
          categoryLabel: 'Sisa Dapur Rumah Tangga',
          estimatedKg: b2cEstimatedWasteKg,
          pickupDate: todayIso,
          pickupSlot: 'Sekalian Antar Ikan',
          pickupAddress: targetAddr,
        });
      }

      toast.success(`Pesanan ${order.id} berhasil dibuat!`);
      router.push('/b2c/orders');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-44">
      {/* Top Header Bar (Figma 437:5002) */}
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
          Ringkasan Pesanan
        </h1>
        <div className="size-10" />
      </header>

      <div className="px-5 pt-4 space-y-3.5">
        {b2cCart.length === 0 ? (
          <div className="bg-white border border-[#e8eef3] rounded-2xl p-8 text-center space-y-3">
            <p className="text-[16px] font-bold text-[#0f172a]">
              Keranjang Belanja Kosong
            </p>
            <p className="text-[13px] text-[#64748b]">
              Pilih ikan segar hasil budidaya sirkular dari Pasar Ikan untuk memulai pesanan.
            </p>
            <Link
              href="/b2c/marketplace"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#00629b] text-white text-[13px] font-semibold"
            >
              Lihat Pasar Ikan
            </Link>
          </div>
        ) : (
          <>
            {/* Order Items (Figma 437:5010) */}
            <div className="space-y-2.5">
              {b2cCart.map((item) => (
                <div
                  key={item.product.id}
                  className="bg-white border border-[#e8eef3] rounded-2xl px-3.5 py-3 flex items-center gap-3"
                >
                  <div className="relative size-14 rounded-2xl overflow-hidden shrink-0">
                    <Image
                      src={item.product.imageUrl}
                      alt={item.product.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-bold text-[#0f172a] truncate">
                      {item.product.name}
                    </p>
                    <p className="text-[12px] font-medium text-[#64748b] truncate">
                      {item.quantityKg} kg · {item.product.farmName}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          updateB2CCartQty(item.product.id, item.quantityKg - 1)
                        }
                        className="size-6 rounded-md border border-[#e8eef3] bg-[#f8fafc] flex items-center justify-center"
                        aria-label="Kurangi"
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="text-[12px] font-bold">
                        {item.quantityKg} kg
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateB2CCartQty(item.product.id, item.quantityKg + 1)
                        }
                        className="size-6 rounded-md border border-[#e8eef3] bg-[#f8fafc] flex items-center justify-center"
                        aria-label="Tambah"
                      >
                        <Plus className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromB2CCart(item.product.id)}
                        className="ml-1 text-rose-500 p-1"
                        aria-label="Hapus item"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[15px] font-bold text-[#0f172a] shrink-0">
                    {formatRupiah(item.quantityKg * item.product.pricePerKgIdr)}
                  </p>
                </div>
              ))}
            </div>

            {/* Metode Pengambilan (Figma 437:5016) */}
            <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3.5">
              <h2 className="text-[17px] font-bold text-[#0f172a]">
                Metode Pengambilan
              </h2>

              <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl p-1 flex gap-1">
                <button
                  type="button"
                  onClick={() => setB2CFulfilment('Antar + Jemput Sampah')}
                  className={`flex-1 py-3 px-2 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 transition ${
                    b2cFulfilment === 'Antar + Jemput Sampah'
                      ? 'bg-[#00629b] text-white'
                      : 'text-[#64748b]'
                  }`}
                >
                  <Home className="size-4" />
                  <span>Kirim ke Rumah</span>
                </button>

                <button
                  type="button"
                  onClick={() => setB2CFulfilment('Ambil di Depot')}
                  className={`flex-1 py-3 px-2 rounded-lg text-[13px] font-semibold flex items-center justify-center gap-1.5 transition ${
                    b2cFulfilment === 'Ambil di Depot'
                      ? 'bg-[#00629b] text-white'
                      : 'text-[#64748b]'
                  }`}
                >
                  <Store className="size-4" />
                  <span>Ambil di Depot</span>
                </button>
              </div>

              <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-xl px-3 py-2.5 flex items-center gap-3">
                <MapPin className="size-5 text-[#00629b] shrink-0" />
                <div className="flex-1 min-w-0">
                  {b2cFulfilment === 'Ambil di Depot' ? (
                    <>
                      <p className="text-[13.5px] font-semibold text-[#0f172a] truncate">
                        Depot Fiscycle (Gratis Ongkir)
                      </p>
                      <p className="text-[12px] text-[#64748b]">
                        Siap diambil hari ini, 09:00 - 17:00 WIB
                      </p>
                    </>
                  ) : (
                    <input
                      type="text"
                      value={buyerAddress}
                      onChange={(e) => setBuyerAddress(e.target.value)}
                      placeholder="Masukkan alamat pengiriman lengkap"
                      className="w-full bg-transparent text-[13px] font-semibold text-[#0f172a] outline-none"
                    />
                  )}
                </div>
              </div>

              {b2cFulfilment === 'Antar + Jemput Sampah' && (
                <div className="rounded-xl bg-[#ecfdf5] border border-[#99f6e4] p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Recycle className="size-4 text-[#0d9488] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold text-[#0f172a]">
                        Titip Sampah Dapur ke Kurir
                      </p>
                      <p className="text-[11px] text-[#0d9488] font-medium">
                        Estimasi +{b2cEstimatedWasteKg * 10} Eco-Points
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-white border border-[#99f6e4] rounded-lg px-2 py-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setB2CEstimatedWasteKg(
                          Math.max(0, b2cEstimatedWasteKg - 1)
                        )
                      }
                      className="size-5 flex items-center justify-center text-[#0f172a]"
                    >
                      <Minus className="size-3" />
                    </button>
                    <span className="text-[12px] font-bold w-9 text-center">
                      {b2cEstimatedWasteKg} kg
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setB2CEstimatedWasteKg(
                          Math.min(15, b2cEstimatedWasteKg + 1)
                        )
                      }
                      className="size-5 flex items-center justify-center text-[#0f172a]"
                    >
                      <Plus className="size-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Eco-Points Discount Toggle (Figma 437:5038) */}
            <div className="bg-white border border-[#e8eef3] rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[15px] font-bold text-[#0f172a]">
                  Gunakan {formatPoints(balancePoints)}
                </p>
                <p className="text-[13px] font-medium text-[#0d9488]">
                  {b2cRedeemPoints
                    ? `Diskon ${formatRupiah(totals.discountIdr)} aktif untuk pesanan ini`
                    : `Hemat hingga ${formatRupiah(balancePoints * 100)} (maks. 20% subtotal)`}
                </p>
              </div>
              <Switch
                checked={b2cRedeemPoints}
                onCheckedChange={setB2CRedeemPoints}
                disabled={balancePoints <= 0}
              />
            </div>

            {/* Rincian Pembayaran (Figma 437:5044) */}
            <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-2.5">
              <p className="text-[15px] font-semibold text-[#0f172a]">
                Rincian Pembayaran
              </p>
              <div className="h-px bg-[#f4f7fa]" />
              <div className="flex items-center justify-between text-[14px]">
                <span className="text-[#64748b]">Harga Ikan ({totalKg} kg)</span>
                <span className="font-semibold text-[#0f172a]">
                  {formatRupiah(totals.subtotalIdr)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[14px]">
                <span className="text-[#64748b]">Ongkos Kirim</span>
                <span className="font-semibold text-[#0f172a]">
                  {formatRupiah(totals.shippingIdr)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[14px]">
                <span className="font-medium text-[#0d9488]">
                  Diskon Eco-Points
                </span>
                <span className="font-semibold text-[#00629b]">
                  −{formatRupiah(totals.discountIdr)}
                </span>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Fixed Checkout Footer (Figma 437:5056) */}
      {b2cCart.length > 0 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-6 pt-3 pb-7 space-y-3 z-30">
          <div className="flex items-baseline justify-between">
            <span className="text-[15px] font-medium text-[#64748b]">
              Total Pembayaran
            </span>
            <span className="text-[26px] font-extrabold text-[#0f172a] leading-none">
              {formatRupiah(totals.totalIdr)}
            </span>
          </div>

          <button
            type="button"
            onClick={handlePlaceOrder}
            disabled={submitting}
            className="w-full h-14 rounded-2xl bg-[#00629b] hover:bg-[#005282] disabled:opacity-60 text-white text-[16px] font-bold transition active:scale-[0.99]"
          >
            {submitting ? 'Memproses Pesanan...' : 'Pesan Ikan'}
          </button>
        </div>
      )}
    </div>
  );
}
