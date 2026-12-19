'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Coins, LogOut, Package, Recycle } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuthStore } from '@/store/useAuthStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { B2C_BUYER_AVATAR } from '@/lib/b2cImages';
import { formatPoints, formatRupiah, pointsToRupiah } from '@/lib/format';

export default function B2CProfilePage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const logout = useAuthStore((s) => s.logout);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);

  const userId = currentUser?.id ?? '';
  const wallet = userId ? getWalletByUserId(userId) : undefined;
  const balancePoints = wallet?.balancePoints ?? 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-8">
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
          Profil Pembeli
        </h1>
        <div className="size-[40px]" />
      </header>

      <div className="px-[20px] pt-[16px] flex flex-col gap-[14px]">
        <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[16px] flex items-center gap-[14px]">
          <div className="size-[52px] rounded-full overflow-hidden border border-[#e8eef3] shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={B2C_BUYER_AVATAR}
              alt={currentUser?.name || 'Profil'}
              className="size-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold text-[#0f172a] truncate">
              {currentUser?.name || 'Pelanggan B2C'}
            </h2>
            <p className="text-[13px] text-[#64748b] truncate">
              {currentUser?.email || '-'}
            </p>
            <p className="text-[12px] text-[#64748b] truncate mt-0.5">
              {currentUser?.address || 'Surabaya'}
            </p>
          </div>
        </section>

        <section className="bg-[#ecfdf5] border border-[#69caaa] rounded-[16px] p-[16px] flex items-center justify-between">
          <div>
            <p className="text-[12px] font-semibold text-[#0d9488] flex items-center gap-1">
              <Coins className="size-3.5" />
              Saldo Eco-Points
            </p>
            <p className="text-[26px] font-extrabold text-[#0f172a] tabular-nums">
              {formatPoints(balancePoints)}
            </p>
            <p className="text-[12px] font-medium text-[#00629b]">
              Setara {formatRupiah(pointsToRupiah(balancePoints))}
            </p>
          </div>
          {wallet && (
            <div className="bg-white p-2 rounded-[12px] border border-[#99f6e4]">
              <QRCodeSVG value={wallet.qrCodePayload} size={72} />
            </div>
          )}
        </section>

        <section className="bg-white border border-[#e8eef3] rounded-[16px] divide-y divide-[#f4f7fa]">
          <Link
            href="/b2c/orders"
            className="px-[16px] py-[14px] flex items-center gap-3 text-[14px] font-semibold text-[#0f172a]"
          >
            <Package className="size-4 text-[#00629b]" />
            <span>Pesanan Saya</span>
          </Link>
          <Link
            href="/b2c/wallet"
            className="px-[16px] py-[14px] flex items-center gap-3 text-[14px] font-semibold text-[#0f172a]"
          >
            <Recycle className="size-4 text-[#0d9488]" />
            <span>Riwayat Sirkular &amp; Eco-Points</span>
          </Link>
        </section>

        <button
          type="button"
          onClick={async () => {
            await logout();
            router.replace('/auth/login');
          }}
          className="w-full h-[48px] rounded-[14px] border border-rose-200 bg-rose-50/70 text-rose-600 text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <LogOut className="size-4" />
          <span>Keluar Akun</span>
        </button>
      </div>
    </div>
  );
}
