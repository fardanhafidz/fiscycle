'use client';

import React from 'react';
import Link from 'next/link';
import { Leaf, PlusCircle } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { POINTS_PER_KG } from '@/lib/constants';
import { formatDateId } from '@/lib/format';

export default function B2CWalletSirkularPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const getWalletByUserId = useWastePointStore((s) => s.getWalletByUserId);
  const contributions = useWastePointStore((s) => s.contributions);

  const userId = currentUser?.id ?? '';
  const wallet = userId ? getWalletByUserId(userId) : undefined;
  const myContributions = contributions.filter(
    (c) => !userId || c.contributorUserId === userId
  );

  const totalWasteKg = wallet?.totalWasteContributedKg ?? 0;
  const co2SavedKg = (totalWasteKg * 0.35).toFixed(1);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] pb-[24px]">
      {/* Top Header Bar (Figma 437:5116) */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#e8eef3] px-[20px] pt-[14px] pb-[14px] flex flex-col gap-[6px]">
        <h1 className="text-[28px] font-bold leading-[34px] text-[#0f172a]">
          Sirkular
        </h1>
        <p className="text-[14px] leading-[20px] text-[#64748b]">
          Setor sampah organik rumah tangga dan ubah menjadi Eco-Points.
        </p>
      </header>

      <div className="px-[20px] pt-[16px] flex flex-col gap-[14px]">
        {/* Dampak Lingkungan Mint Hero Card (Figma 437:5121) */}
        <section className="bg-[#ecfdf5] border border-[#69caaa] rounded-[16px] p-[18px] flex flex-col gap-[14px]">
          <div className="flex flex-col gap-[4px]">
            <p className="text-[44px] font-extrabold leading-[48px] text-[#0f172a] tabular-nums">
              {totalWasteKg} kg
            </p>
            <p className="text-[15px] font-semibold leading-[20px] text-[#00629b]">
              Sampah Disetor
            </p>
          </div>

          <div className="flex items-center gap-[10px]">
            <Leaf className="size-[20px] text-[#0d9488] shrink-0" />
            <div className="flex items-baseline gap-[8px]">
              <span className="text-[20px] font-extrabold leading-[24px] text-[#0d9488] tabular-nums">
                {co2SavedKg} kg
              </span>
              <span className="text-[14px] font-medium leading-[20px] text-[#64748b]">
                CO2 berkurang
              </span>
            </div>
          </div>
        </section>

        {/* Primary CTA Button (Figma 437:5132) */}
        <Link
          href="/b2c/waste"
          className="w-full h-[58px] rounded-[16px] bg-[#00629b] hover:bg-[#005282] text-white text-[16px] font-bold leading-[22px] flex items-center justify-center gap-[10px] transition-colors"
        >
          <PlusCircle className="size-[20px]" />
          <span>Setor Sampah Organik</span>
        </Link>

        {/* Riwayat Setoran (Figma 437:5137) */}
        <section className="bg-white border border-[#e8eef3] rounded-[16px] p-[16px] flex flex-col gap-[12px]">
          <h2 className="text-[18px] font-bold leading-[24px] text-[#0f172a]">
            Riwayat Setoran
          </h2>

          {myContributions.length === 0 ? (
            <p className="text-[13px] text-[#64748b] py-2">
              Belum ada setoran sampah organik tercatat.
            </p>
          ) : (
            <div className="flex flex-col gap-[12px]">
              {myContributions.map((item, idx) => {
                const kgVal = (item.actualKg ?? item.estimatedKg)
                  .toString()
                  .replace('.', ',');
                const title = item.pickupAddress.split('(')[0]?.trim() || item.categoryLabel;
                const isVerified = item.status === 'Diterima';

                return (
                  <React.Fragment key={item.id}>
                    {idx > 0 && <div className="h-px bg-[#f4f7fa]" />}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex flex-col gap-[2px] min-w-0">
                        <p className="text-[15px] font-semibold leading-[20px] text-[#0f172a] truncate">
                          {title}
                        </p>
                        <p className="text-[13px] font-medium leading-[18px] text-[#64748b]">
                          {formatDateId(item.pickupDate)} · {kgVal} kg
                        </p>
                      </div>
                      <span
                        className={`text-[15px] font-bold leading-[20px] whitespace-nowrap tabular-nums ${
                          isVerified ? 'text-[#0d9488]' : 'text-[#d97706]'
                        }`}
                      >
                        {isVerified
                          ? `+${item.pointsAwarded} Poin`
                          : `+${Math.round(item.estimatedKg * POINTS_PER_KG)} (Est)`}
                      </span>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
