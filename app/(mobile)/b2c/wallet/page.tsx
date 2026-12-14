'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Coins,
  Leaf,
  LogOut,
  Plus,
  QrCode,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useAuthStore } from '@/store/useAuthStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatDateId, formatPoints, formatRupiah, pointsToRupiah } from '@/lib/format';

export default function B2CWalletSirkularPage() {
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const logout = useAuthStore((s) => s.logout);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);
  const contributions = useWastePointStore((s) => s.contributions);
  const [showQr, setShowQr] = useState(false);

  const userId = currentUser?.id ?? '';
  const wallet = userId ? getWalletByUserId(userId) : undefined;
  const myContributions = contributions.filter(
    (c) => !userId || c.contributorUserId === userId
  );

  const totalWasteKg = wallet?.totalWasteContributedKg ?? 0;
  const co2SavedKg = (totalWasteKg * 0.35).toFixed(1);
  const balancePoints = wallet?.balancePoints ?? 0;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-28">
      {/* Top Header Bar (Figma 437:5116) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-5 pt-4 pb-3.5 space-y-1">
        <div className="flex items-center justify-between">
          <h1 className="text-[28px] font-bold text-[#0f172a] leading-tight">
            Sirkular
          </h1>
          <button
            type="button"
            onClick={() => setShowQr((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#eff6ff] border border-[#bfdbfe] px-3 py-1.5 text-[12px] font-semibold text-[#00629b]"
          >
            <QrCode className="size-3.5" />
            <span>{showQr ? 'Tutup QR' : 'QR Dompet'}</span>
          </button>
        </div>
        <p className="text-[13.5px] text-[#64748b]">
          Setor sampah organik rumah tangga dan ubah menjadi Eco-Points.
        </p>
      </header>

      <div className="px-5 pt-4 space-y-4">
        {/* Optional QR Card */}
        {showQr && wallet && (
          <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 flex flex-col items-center text-center space-y-2.5">
            <QRCodeSVG value={wallet.qrCodePayload} size={136} />
            <div>
              <p className="font-mono text-[12px] font-bold text-[#00629b]">
                {wallet.qrCodePayload}
              </p>
              <p className="text-[12px] text-[#64748b]">
                Tunjukkan ke kurir atau petugas Drop Point Superindo Poin
              </p>
            </div>
          </div>
        )}

        {/* Dampak Lingkungan Mint Hero Card (Figma 437:5121) */}
        <div className="bg-[#ecfdf5] border border-[#69caaa] rounded-2xl p-4.5 space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[42px] font-extrabold text-[#0f172a] leading-none tracking-tight">
                {totalWasteKg} kg
              </p>
              <p className="text-[15px] font-semibold text-[#00629b] mt-1">
                Sampah Disetor
              </p>
            </div>

            <div className="rounded-xl bg-white border border-[#99f6e4] px-3 py-2 text-right">
              <p className="text-[10.5px] font-medium text-[#64748b] flex items-center justify-end gap-1">
                <Coins className="size-3 text-[#0d9488]" />
                Saldo Eco-Points
              </p>
              <p className="text-[16px] font-extrabold text-[#0d9488]">
                {formatPoints(balancePoints)}
              </p>
              <p className="text-[10.5px] font-semibold text-[#00629b]">
                Setara {formatRupiah(pointsToRupiah(balancePoints))}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Leaf className="size-5 text-[#0d9488] shrink-0" />
            <div className="flex items-baseline gap-2">
              <span className="text-[20px] font-extrabold text-[#0d9488]">
                {co2SavedKg} kg
              </span>
              <span className="text-[14px] font-medium text-[#64748b]">
                CO2 berkurang
              </span>
            </div>
          </div>
        </div>

        {/* Primary CTA Button (Figma 437:5132) */}
        <Link
          href="/b2c/waste"
          className="w-full h-14 rounded-2xl bg-[#00629b] hover:bg-[#005282] text-white text-[16px] font-bold flex items-center justify-center gap-2.5 transition"
        >
          <Plus className="size-5" />
          <span>Setor Sampah Organik</span>
        </Link>

        {/* Riwayat Setoran Card (Figma 437:5137) */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[18px] font-bold text-[#0f172a]">
              Riwayat Setoran
            </h2>
            <span className="text-[12px] text-[#64748b]">
              {myContributions.length} catatan
            </span>
          </div>

          {myContributions.length === 0 ? (
            <p className="text-[13px] text-[#64748b] py-3">
              Belum ada setoran sampah organik tercatat.
            </p>
          ) : (
            <div className="divide-y divide-[#f4f7fa]">
              {myContributions.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-[14.5px] font-semibold text-[#0f172a] truncate">
                      {item.pickupAddress}
                    </p>
                    <p className="text-[12.5px] font-medium text-[#64748b]">
                      {formatDateId(item.pickupDate)} ·{' '}
                      {item.actualKg ?? item.estimatedKg} kg · {item.status}
                    </p>
                  </div>
                  <span
                    className={`text-[14px] font-bold shrink-0 ${
                      item.status === 'Diterima'
                        ? 'text-[#0d9488]'
                        : 'text-[#d97706]'
                    }`}
                  >
                    {item.status === 'Diterima'
                      ? `+${item.pointsAwarded} Poin`
                      : `+${item.estimatedKg * 10} (Est)`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Account Quick Controls */}
        <div className="bg-white border border-[#e8eef3] rounded-2xl p-4 space-y-2.5">
          <div>
            <p className="text-[14px] font-bold text-[#0f172a]">
              {currentUser?.name || 'Pelanggan B2C'}
            </p>
            <p className="text-[12px] text-[#64748b]">
              {currentUser?.email || '-'}
            </p>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              router.replace('/auth/login');
            }}
            className="w-full py-2.5 rounded-xl border border-rose-200 bg-rose-50/60 text-rose-600 text-[13px] font-semibold flex items-center justify-center gap-1.5"
          >
            <LogOut className="size-4" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </div>
    </div>
  );
}
