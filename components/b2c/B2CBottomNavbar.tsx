'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ClipboardList, Recycle } from 'lucide-react';
import { useB2BCartStore } from '@/store/useB2BCartStore';

export default function B2CBottomNavbar() {
  const pathname = usePathname();
  const { b2cCart } = useB2BCartStore();
  const totalCartKg = b2cCart.reduce((acc, item) => acc + item.quantityKg, 0);

  // Hide bottom bar on focused sub-screens like product detail & checkout (3.03, 3.04) that have dedicated sticky action CTAs
  if (pathname.startsWith('/b2c/products/') || pathname.startsWith('/b2c/checkout')) {
    return null;
  }

  const navItems = [
    {
      label: 'Beranda',
      href: '/b2c/marketplace',
      icon: Home,
      isActive:
        pathname === '/b2c' ||
        pathname === '/b2c/marketplace' ||
        pathname.startsWith('/b2c/farms'),
      badge: null as string | null,
    },
    {
      label: 'Pesanan',
      href: '/b2c/orders',
      icon: ClipboardList,
      isActive: pathname.startsWith('/b2c/orders'),
      badge: totalCartKg > 0 ? `${totalCartKg} kg` : null,
    },
    {
      label: 'Sirkular',
      href: '/b2c/wallet',
      icon: Recycle,
      isActive:
        pathname.startsWith('/b2c/wallet') ||
        pathname.startsWith('/b2c/points') ||
        pathname.startsWith('/b2c/waste') ||
        pathname.startsWith('/b2c/profile'),
      badge: null,
    },
  ];

  return (
    <nav
      aria-label="Navigasi Utama Pembeli"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-50 bg-white border-t border-[#e2e8f0] h-[72px] px-3 flex items-center"
    >
      <div className="grid grid-cols-3 w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-1 py-1.5 relative transition-colors"
            >
              <div className="relative">
                <Icon
                  className={`size-[22px] ${
                    item.isActive ? 'text-[#00629b]' : 'text-[#475569]'
                  }`}
                  strokeWidth={item.isActive ? 2.2 : 1.75}
                />
                {item.badge && (
                  <span className="absolute -top-1.5 -right-5 bg-[#00629b] text-white text-[9px] font-bold px-1.5 rounded-full leading-tight">
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[12px] leading-[16px] ${
                  item.isActive
                    ? 'font-semibold text-[#00629b]'
                    : 'font-medium text-[#475569]'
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
