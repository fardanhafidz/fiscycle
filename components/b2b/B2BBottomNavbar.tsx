'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ShoppingBag, PackageCheck, Recycle } from 'lucide-react';

export default function B2BBottomNavbar() {
  const pathname = usePathname();

  const navItems = [
    {
      label: 'Beranda',
      href: '/b2b/dashboard',
      icon: Home,
      isActive: pathname === '/b2b/dashboard' || pathname === '/b2b',
    },
    {
      label: 'Katalog',
      href: '/b2b/procurement',
      icon: ShoppingBag,
      isActive: pathname.startsWith('/b2b/procurement'),
    },
    {
      label: 'Pesanan',
      href: '/b2b/orders',
      icon: PackageCheck,
      isActive: pathname.startsWith('/b2b/orders'),
    },
    {
      label: 'Sirkular',
      href: '/b2b/waste',
      icon: Recycle,
      isActive:
        pathname.startsWith('/b2b/waste') ||
        pathname.startsWith('/b2b/wallet') ||
        pathname.startsWith('/b2b/profile'),
    },
  ];

  return (
    <nav
      aria-label="Navigasi B2B"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-50 bg-white border-t border-[#e2e8f0] h-[64px]"
    >
      <div className="grid grid-cols-4 h-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-[2px] transition-colors"
            >
              <Icon
                className={`size-[22px] ${
                  item.isActive ? 'text-[#00629b]' : 'text-[#64748b]'
                }`}
                strokeWidth={item.isActive ? 2.2 : 1.75}
              />
              <span
                className={`text-[11px] leading-[16px] ${
                  item.isActive
                    ? 'font-semibold text-[#00629b]'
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
