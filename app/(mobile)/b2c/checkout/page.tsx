'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ChevronLeft,
  MapPin,
  Minus,
  Plus,
  Store,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { getB2CProductImage } from '@/lib/b2cImages';
import { computePointRedemption } from '@/lib/pricing';
import { formatRupiah } from '@/lib/format';

export default function B2CCheckoutPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const b2cCart = useB2BCartStore((s) => s.b2cCart);
  const b2cFulfilment = useB2BCartStore((s) => s.b2cFulfilment);
  const b2cRedeemPoints = useB2BCartStore((s) => s.b2cRedeemPoints);
  const updateB2CCartQty = useB2BCartStore((s) => s.updateB2CCartQty);
  const removeFromB2CCart = useB2BCartStore((s) => s.removeFromB2CCart);
  const setB2CFulfilment = useB2BCartStore((s) => s.setB2CFulfilment);
  const setB2CRedeemPoints = useB2BCartStore((s) => s.setB2CRedeemPoints);
  const computeB2CCheckoutTotals = useB2BCartStore(
    (s) => s.computeB2CCheckoutTotals
  );
  const submitB2COrder = useB2BCartStore((s) => s.submitB2COrder);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);

  const [buyerAddress, setBuyerAddress] = useState(
    currentUser?.address || 'Jl. Manyar Kertoarjo No. 21, Surabaya'
  );
  const [editingAddress, setEditingAddress] = useState(false);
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
  const maxRedeemPreview = computePointRedemption({
    balancePoints,
    subtotalIdr: totals.subtotalIdr,
    enabled: true,
  });
  const totalKg = b2cCart.reduce((sum, item) => sum + item.quantityKg, 0);

  const handlePlaceOrder = async () => {
    if (b2cCart.length === 0 || submitting) return;
    if (!user.id) {
      toast.error('Sesi akun tidak ditemukan.');
      return;
    }
    const targetAddr =
      b2cFulfilment === 'Ambil di Depot'
        ? 'Depot Fiscycle (Ambil di Tambak)'
        : buyerAddress.trim();
    if (!targetAddr) {
      toast.error('Masukkan alamat pengiriman terlebih dahulu');
      setEditingAddress(true);
      return;
    }

    setSubmitting(true);
    try {
      const order = await submitB2COrder(user, balancePoints, targetAddr);
      toast.success(`Pesanan ${order.id} berhasil dibuat!`);
      router.push('/b2c/orders');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat pesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-[156px]">
      {/* Top Header Bar (Figma 437:5002) */}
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
          Ringkasan Pesanan
        </h1>
        <div className="size-[40px]" />
      </header>

      <div className="px-[20px] pt-[16px] flex flex-col gap-[12px]">
        {b2cCart.length === 0 ? (
          <div className="bg-white border border-[#e8eef3] rounded-[16px] p-8 text-center flex flex-col items-center gap-3">
            <p className="text-[16px] font-bold text-[#0f172a]">
              Keranjang Belanja Kosong
            </p>
            <p className="text-[13px] text-[#64748b]">
              Pilih ikan segar dari tambak mitra untuk memulai pesanan Anda.
            </p>
            <Link
              href="/b2c/marketplace"
              className="px-5 py-2.5 rounded-[12px] bg-[#00629b] text-white text-[13px] font-semibold"
            >
              Jelajahi Tambak
            </Link>
          </div>
        ) : (
          <>
            {/* Order Item Card(s) (Figma 437:5010) */}
            <div className="flex flex-col gap-[10px]">
              {b2cCart.map((item) => (
                <article
                  key={item.product.id}
                  className="bg-white border border-[#e8eef3] rounded-[16px] px-[14px] py-[12px] flex items-center gap-[12px]"
                >
                  <div className="size-[56px] rounded-[16px] overflow-hidden shrink-0 bg-[#ebf5fa]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getB2CProductImage(
                        item.product.species,
                        item.product.imageUrl
                      )}
                      alt={item.product.name}
                      className="size-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-[4px]">
                    <p className="text-[15px] font-bold leading-[20px] text-[#0f172a] truncate">
                      {item.product.name}
                    </p>
                    <p className="text-[13px] font-medium leading-[18px] text-[#64748b] truncate">
                      {item.quantityKg} kg · {item.product.farmName.split('·')[0].trim()}
                    </p>
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateB2CCartQty(item.product.id, item.quantityKg - 1)
                        }
                        aria-label="Kurangi"
                        className="size-[22px] rounded-[6px] border border-[#e8eef3] bg-[#f8fafc] flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="text-[12px] font-bold tabular-nums">
                        {item.quantityKg} kg
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateB2CCartQty(
                            item.product.id,
                            Math.min(
                              item.product.stockAvailableKg,
                              item.quantityKg + 1
                            )
                          )
                        }
                        aria-label="Tambah"
                        className="size-[22px] rounded-[6px] border border-[#e8eef3] bg-[#f8fafc] flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="size-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromB2CCart(item.product.id)}
                        aria-label="Hapus item"
                        className="text-rose-500 p-0.5 ml-1 cursor-pointer"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[16px] font-bold leading-[22px] text-[#0f172a] shrink-0 tabular-nums">
                    {formatRupiah(item.quantityKg * item.product.pricePerKgIdr)}
                  </p>
                </article>
              ))}
            </div>

            {/* Metode Pengambilan (Figma 437:5016) */}
            <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[16px] flex flex-col gap-[14px]">
              <h2 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
                Metode Pengambilan
              </h2>

              <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-[12px] p-[4px] flex gap-[4px]">
                <button
                  type="button"
                  onClick={() => setB2CFulfilment('Antar + Jemput Sampah')}
                  className={`flex-1 py-[14px] px-[10px] rounded-[9px] text-[14px] flex items-center justify-center gap-[8px] cursor-pointer transition-colors ${
                    b2cFulfilment === 'Antar + Jemput Sampah'
                      ? 'bg-[#00629b] text-white font-semibold'
                      : 'text-[#64748b] font-medium'
                  }`}
                >
                  <Truck className="size-[18px] shrink-0" />
                  <span className="whitespace-nowrap">Kirim ke Rumah</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setB2CFulfilment('Ambil di Depot');
                    setEditingAddress(false);
                  }}
                  className={`flex-1 py-[14px] px-[10px] rounded-[10px] text-[14px] flex items-center justify-center gap-[8px] cursor-pointer transition-colors ${
                    b2cFulfilment === 'Ambil di Depot'
                      ? 'bg-[#00629b] text-white font-semibold'
                      : 'text-[#64748b] font-medium'
                  }`}
                >
                  <Store className="size-[18px] shrink-0" />
                  <span className="whitespace-nowrap">Ambil di Tambak</span>
                </button>
              </div>

              <div className="bg-[#f8fafc] border border-[#e8eef3] rounded-[12px] px-[12px] py-[10px] flex items-center gap-[12px]">
                <MapPin className="size-[20px] text-[#00629b] shrink-0" />
                <div className="flex-1 min-w-0">
                  {b2cFulfilment === 'Ambil di Depot' ? (
                    <>
                      <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
                        Depot Fiscycle (Ambil di Tambak)
                      </p>
                      <p className="text-[13px] leading-[18px] text-[#64748b]">
                        Gratis ongkos kirim
                      </p>
                    </>
                  ) : editingAddress ? (
                    <input
                      type="text"
                      value={buyerAddress}
                      onChange={(e) => setBuyerAddress(e.target.value)}
                      placeholder="Masukkan alamat lengkap"
                      className="w-full bg-white border border-[#cbd5e1] rounded-[8px] px-2.5 py-1.5 text-[13px] text-[#0f172a] focus:outline-none focus:border-[#00629b]"
                    />
                  ) : (
                    <>
                      <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] line-clamp-2">
                        {buyerAddress}
                      </p>
                      <p className="text-[13px] leading-[18px] text-[#64748b]">
                        Estimasi tiba besok · Rantai Dingin
                      </p>
                    </>
                  )}
                </div>
                {b2cFulfilment === 'Antar + Jemput Sampah' && (
                  <button
                    type="button"
                    onClick={() => setEditingAddress((v) => !v)}
                    className="text-[14px] font-semibold leading-[20px] text-[#00629b] shrink-0 cursor-pointer"
                  >
                    {editingAddress ? 'Simpan' : 'Ubah'}
                  </button>
                )}
              </div>
            </section>

            {/* Eco-Points Discount Toggle (Figma 437:5038) */}
            <section className="bg-white border border-[#e8eef3] rounded-[16px] px-[16px] py-[14px] flex items-center justify-between gap-3">
              <div className="flex-1 min-w-0 flex flex-col gap-[4px]">
                <p className="text-[15px] font-bold leading-[20px] text-[#0f172a]">
                  Gunakan {balancePoints.toLocaleString('id-ID')} Eco-Points
                </p>
                <p className="text-[13px] font-medium leading-[18px] text-[#0d9488]">
                  {b2cRedeemPoints && totals.discountIdr > 0
                    ? `Diskon ${formatRupiah(totals.discountIdr)} aktif untuk pesanan ini`
                    : balancePoints > 0
                    ? `Potongan hingga ${formatRupiah(maxRedeemPreview.discountIdr)} (maks. 20%)`
                    : 'Setor sampah organik untuk kumpulkan poin'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={b2cRedeemPoints}
                aria-label="Gunakan Eco-Points"
                disabled={balancePoints <= 0}
                onClick={() => setB2CRedeemPoints(!b2cRedeemPoints)}
                className={`relative h-[30px] w-[52px] rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-40 ${
                  b2cRedeemPoints && balancePoints > 0
                    ? 'bg-[#0d9488]'
                    : 'bg-[#cbd5e1]'
                }`}
              >
                <span
                  className={`absolute top-[3px] size-[24px] rounded-full bg-white shadow-xs transition-transform ${
                    b2cRedeemPoints && balancePoints > 0
                      ? 'translate-x-[25px] left-0'
                      : 'translate-x-[3px] left-0'
                  }`}
                />
              </button>
            </section>

            {/* Rincian Pembayaran (Figma 437:5044) */}
            <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[16px] flex flex-col gap-[10px]">
              <h2 className="text-[15px] font-semibold leading-[20px] text-[#0f172a]">
                Rincian Pembayaran
              </h2>
              <div className="h-px bg-[#f4f7fa]" />
              <div className="flex items-center justify-between text-[14px] leading-[20px]">
                <span className="text-[#64748b]">Harga Ikan ({totalKg} kg)</span>
                <span className="font-semibold text-[#0f172a] tabular-nums">
                  {formatRupiah(totals.subtotalIdr)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[14px] leading-[20px]">
                <span className="text-[#64748b]">Ongkos Kirim</span>
                <span className="font-semibold text-[#0f172a] tabular-nums">
                  {totals.shippingIdr === 0
                    ? 'Gratis'
                    : formatRupiah(totals.shippingIdr)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[14px] leading-[20px]">
                <span className="font-medium text-[#0d9488]">
                  Diskon Eco-Points
                </span>
                <span className="font-semibold text-[#00629b] tabular-nums">
                  {totals.discountIdr > 0
                    ? `−${formatRupiah(totals.discountIdr)}`
                    : 'Rp 0'}
                </span>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Checkout Footer (Figma 437:5056) */}
      {b2cCart.length > 0 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e8eef3] px-[24px] pt-[12px] pb-[24px] flex flex-col gap-[16px] z-30">
          <div className="flex items-baseline justify-between">
            <span className="text-[15px] font-medium leading-[20px] text-[#64748b]">
              Total Pembayaran
            </span>
            <span className="text-[28px] font-extrabold leading-[34px] text-[#0f172a] tabular-nums">
              {formatRupiah(totals.totalIdr)}
            </span>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={handlePlaceOrder}
            className="w-full h-[58px] rounded-[16px] bg-[#00629b] hover:bg-[#005282] disabled:opacity-60 text-white text-[16px] font-bold leading-[22px] cursor-pointer transition-colors"
          >
            {submitting ? 'Memproses Pesanan...' : 'Pesan Ikan'}
          </button>
        </div>
      )}
    </div>
  );
}
