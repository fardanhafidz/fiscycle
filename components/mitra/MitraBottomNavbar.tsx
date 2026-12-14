'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Waves, RefreshCw } from 'lucide-react';

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  matcher: (pathname: string) => boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Beranda',
    href: '/mitra/dashboard',
    icon: Home,
    matcher: (path) =>
      path === '/mitra/dashboard' ||
      path === '/mitra' ||
      path.startsWith('/mitra/devices') ||
      path.startsWith('/mitra/harvest') ||
      path.startsWith('/mitra/insights') ||
      path.startsWith('/mitra/reports') ||
      path.startsWith('/mitra/profile'),
  },
  {
    label: 'Kolam',
    href: '/mitra/ponds',
    icon: Waves,
    matcher: (path) =>
      path.startsWith('/mitra/ponds') ||
      path.startsWith('/mitra/farms') ||
      path.startsWith('/mitra/cycles') ||
      path.startsWith('/mitra/production') ||
      path.startsWith('/mitra/feed'),
  },
  {
    label: 'Sirkular',
    href: '/mitra/bsf',
    icon: RefreshCw,
    matcher: (path) => path.startsWith('/mitra/bsf'),
  },
];

export function MitraBottomNavbar() {
  const pathname = usePathname();

  if (pathname.startsWith('/mitra/onboarding')) {
    return null;
  }

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-50 select-none bg-white border-t border-[#e2e8f0] h-[64px]"
    >
      <div className="grid grid-cols-3 h-full">
        {NAV_ITEMS.map((item) => {
          const isActive = item.matcher(pathname);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-[2px] transition-colors"
            >
              <Icon
                className={`size-[22px] ${
                  isActive ? 'text-[#0c6b98]' : 'text-[#64748b]'
                }`}
                strokeWidth={isActive ? 2.2 : 1.75}
              />
              <span
                className={`text-[11px] leading-[16px] whitespace-nowrap ${
                  isActive
                    ? 'font-semibold text-[#0c6b98]'
                    : 'font-medium text-[#64748b]'
                }`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
