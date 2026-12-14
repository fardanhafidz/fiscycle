'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Bell, ChevronDown } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';
import { MitraDrawerMenu } from './MitraDrawerMenu';

interface MitraHeaderProps {
  showGreeting?: boolean;
}

export function MitraHeader({ showGreeting = true }: MitraHeaderProps) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const farm = useMitraStore((s) => s.farm);
  const ponds = useMitraStore((s) => s.ponds);

  const fullName = currentUser?.name || 'Mitra';
  const initial = fullName.trim().charAt(0).toUpperCase() || 'M';
  const farmName = farm.name || 'Tambak Mitra';
  const criticalCount = ponds.filter((p) => p.status === 'Kritis').length;

  return (
    <header className="bg-white border-b border-[#e7eff4] sticky top-0 z-40 select-none">
      {/* Brand Bar (Figma 171:161 / 69:72075) */}
      <div className="flex h-[46px] items-center justify-between pl-[11px] pr-[16px]">
        <Link href="/mitra/dashboard" className="flex items-center">
          <Image
            src="/images/desktop-brand-logo.png"
            alt="Fiscycle"
            width={87}
            height={36}
            className="h-[36px] w-auto object-contain"
            priority
          />
        </Link>

        {/* Right Header Actions: Menu + Notifications */}
        <div className="flex items-center gap-[12px]">
          <MitraDrawerMenu />

          <Link
            href="/mitra/insights"
            className="relative flex size-7 items-center justify-center rounded-full text-[#173251] hover:bg-[#f3f9fc] transition-colors"
            aria-label="Notifikasi dan Peringatan"
          >
            <Bell className="size-[19px]" strokeWidth={1.9} />
            {criticalCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-[#f34860] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                {criticalCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Account Context Bar (Figma 69:73104 / 69:72087) */}
      {showGreeting && (
        <div className="flex items-center justify-between px-[16px] pt-[3px] pb-[12px]">
          <div className="flex flex-col gap-[2px]">
            <Link
              href="/mitra/farms"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#173251] hover:text-[#00629b] transition-colors leading-normal"
            >
              <span>{farmName}</span>
              <ChevronDown className="size-3 text-[#173251]" />
            </Link>
            <p className="text-[9px] font-normal text-[#8192a5] leading-normal">
              Mitra {farmName} · {fullName}
            </p>
          </div>

          <Link
            href="/mitra/profile"
            className="flex size-[28px] shrink-0 items-center justify-center rounded-full bg-[#e2f3fc] text-[11px] font-bold text-[#00629b] hover:bg-[#cdeafc] transition-colors"
            aria-label="Profil Mitra"
          >
            {initial}
          </Link>
        </div>
      )}
    </header>
  );
}
