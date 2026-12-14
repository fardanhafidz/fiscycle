'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import {
  Building2,
  ChevronLeft,
  Coins,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatDateId, formatPoints, formatRupiah, pointsToRupiah } from '@/lib/format';

export default function B2BProfileWalletPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const logout = useAuthStore((s) => s.logout);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);

  const userId = currentUser?.id ?? '';
  const wallet = userId ? getWalletByUserId(userId) : undefined;

  const balancePoints = wallet?.balancePoints ?? 0;
  const totalKg = wallet?.totalWasteContributedKg ?? 0;
  const transactions = wallet?.transactions ?? [];
  const userName = currentUser?.name || 'Mitra B2B';
  const orgName = currentUser?.organizationName || 'Mitra B2B Horeka';
  const userEmail = currentUser?.email || '-';
  const userPhone = currentUser?.phone || '-';

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-24">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-4 py-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => router.back()}
          className="size-9 rounded-full bg-[#f8fafc] border border-[#e8eef3] flex items-center justify-center text-[#0f172a]"
          aria-label="Kembali"
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="text-center">
          <h1 className="text-[15px] font-bold text-[#0f172a]">
            Dompet &amp; Profil Mitra B2B
          </h1>
          <p className="text-[11px] text-[#64748b]">{orgName}</p>
        </div>
        <div className="size-9" />
      </header>

      <div className="px-4 pt-4 space-y-4">
        {/* Company Card */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 flex items-center gap-3.5">
          <div className="size-12 rounded-xl bg-[#eff6ff] text-[#00629b] flex items-center justify-center shrink-0">
            <Building2 className="size-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-[15px] font-bold text-[#0f172a] truncate">
                {orgName}
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf5] px-2 py-0.5 text-[10px] font-bold text-[#0d9488] shrink-0">
                <ShieldCheck className="size-3" />
                Terverifikasi
              </span>
            </div>
            <p className="text-[12px] font-medium text-[#475569]">
              PIC: {userName} · {userPhone}
            </p>
            <p className="text-[11px] text-[#64748b] truncate">{userEmail}</p>
          </div>
        </div>

        {/* Wallet Hero & QR Card */}
        <div className="bg-[#00629b] text-white rounded-2xl p-4 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11.5px] text-sky-100 font-medium flex items-center gap-1.5">
                <Coins className="size-3.5" />
                Saldo Circular Points ({wallet?.id ?? 'WAL-0007'})
              </p>
              <p className="text-[28px] font-extrabold leading-tight mt-0.5">
                {formatPoints(balancePoints)}
              </p>
              <p className="text-[12px] text-sky-100">
                Setara potongan {formatRupiah(pointsToRupiah(balancePoints))}
              </p>
            </div>

            {wallet && (
              <div className="bg-white p-2 rounded-xl shrink-0">
                <QRCodeSVG value={wallet.qrCodePayload} size={64} />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-white/15 pt-3 text-[11.5px]">
            <div>
              <p className="text-sky-100">Total Limbah Dapur</p>
              <p className="font-bold text-[14px]">{totalKg} kg</p>
            </div>
            <div>
              <p className="text-sky-100">Total Poin Ditukar</p>
              <p className="font-bold text-[14px]">
                {formatPoints(wallet?.lifetimeRedeemedPoints ?? 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Ledger */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
          <h2 className="text-[15px] font-bold text-[#0f172a]">
            Buku Besar Kredit Sirkular
          </h2>

          {transactions.length === 0 ? (
            <p className="text-[12.5px] text-[#64748b]">
              Belum ada mutasi transaksi poin.
            </p>
          ) : (
            <div className="divide-y divide-[#f4f7fa]">
              {transactions.map((tx) => {
                const isEarn = tx.pointsDelta >= 0;
                return (
                  <div
                    key={tx.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#0f172a] truncate">
                        {tx.description}
                      </p>
                      <p className="text-[11px] text-[#64748b]">
                        <span className="font-mono">{tx.id}</span> ·{' '}
                        {formatDateId(tx.createdAt.split('T')[0])}
                      </p>
                    </div>
                    <span
                      className={`text-[13px] font-bold shrink-0 ${
                        isEarn ? 'text-[#0d9488]' : 'text-rose-600'
                      }`}
                    >
                      {isEarn ? `+${tx.pointsDelta}` : tx.pointsDelta} Poin
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Logout */}
        <div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace('/auth/login');
            }}
            className="w-full h-11 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-[12.5px] font-semibold flex items-center justify-center gap-1.5"
          >
            <LogOut className="size-4" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
}
