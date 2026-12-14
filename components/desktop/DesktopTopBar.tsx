'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, LogOut } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';

interface DesktopTopBarProps {
  title: string;
  subtitle?: string;
  breadcrumb?: string;
}

export default function DesktopTopBar({ title, subtitle, breadcrumb }: DesktopTopBarProps) {
  const router = useRouter();
  const { currentUser, logout } = useAuthStore();
  const { farm, ponds } = useMitraStore();

  const fullName = currentUser?.name || 'Mitra Tambak';
  const initials = fullName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const criticalCount = ponds.filter(
    (p) => p.status === 'Kritis' || p.status === 'Perhatian'
  ).length;

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-[#e7eff4] px-6 py-3.5 flex items-center justify-between">
      <div>
        {breadcrumb && (
          <p className="text-[11px] font-medium text-[#8192a5] mb-0.5">{breadcrumb}</p>
        )}
        <h1 className="text-[20px] font-bold text-[#173251] leading-tight">{title}</h1>
        {subtitle && <p className="text-[12px] text-[#64748b] mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/desktop/insights"
          className="relative size-9 rounded-full bg-[#f3f9fc] border border-[#e2e8f0] flex items-center justify-center text-[#173251] hover:bg-[#e2f3fc] transition"
          aria-label="Peringatan Kualitas Air"
        >
          <Bell className="size-4" />
          {criticalCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] rounded-full bg-[#f34860] text-white text-[10px] font-bold flex items-center justify-center px-1">
              {criticalCount}
            </span>
          )}
        </Link>

        <div className="flex items-center gap-2.5 pl-2 border-l border-[#e7eff4]">
          <div className="size-8 rounded-full bg-[#00629b] text-white flex items-center justify-center text-[11px] font-bold">
            {initials || 'M'}
          </div>
          <div className="leading-tight">
            <p className="text-[12px] font-bold text-[#173251]">{fullName}</p>
            <p className="text-[10px] text-[#8192a5]">{farm.name || 'Tambak Mitra'}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={async () => {
            await logout();
            router.replace('/auth/login');
          }}
          title="Keluar Akun"
          className="p-2 rounded-lg text-[#64748b] hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </header>
  );
}
