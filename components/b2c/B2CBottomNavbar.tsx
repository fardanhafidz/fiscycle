'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ShoppingBag, Recycle } from 'lucide-react';

export function shouldHideB2CBottomNav(pathname: string): boolean {
  return (
    pathname.startsWith('/b2c/farms/') ||
    pathname.startsWith('/b2c/products/') ||
    pathname.startsWith('/b2c/checkout') ||
    pathname.startsWith('/b2c/waste') ||
    pathname.startsWith('/b2c/profile')
  );
}

export default function B2CBottomNavbar() {
  const pathname = usePathname();

  if (shouldHideB2CBottomNav(pathname)) {
    return null;
  }

  const navItems = [
    {
      label: 'Beranda',
      href: '/b2c/marketplace',
      icon: Home,
      isActive: pathname === '/b2c' || pathname === '/b2c/marketplace',
      activeColor: 'text-[#00629b]',
    },
    {
      label: 'Pesanan',
      href: '/b2c/orders',
      icon: ShoppingBag,
      isActive: pathname.startsWith('/b2c/orders'),
      activeColor: 'text-[#00629b]',
    },
    {
      label: 'Sirkular',
      href: '/b2c/wallet',
      icon: Recycle,
      isActive:
        pathname.startsWith('/b2c/wallet') ||
        pathname.startsWith('/b2c/points'),
      activeColor: 'text-[#0d9488]',
    },
  ];

  return (
    <nav
      aria-label="Navigasi Utama Pembeli"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] z-50 bg-white border-t border-[#cbd5e1] h-[82px] px-[12px] py-[18px] flex items-center justify-center"
    >
      <div className="grid grid-cols-3 w-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center gap-[4px] px-[16px] py-[6px] transition-colors"
            >
              <Icon
                className={`size-[22px] ${
                  item.isActive ? item.activeColor : 'text-[#475569]'
                }`}
                strokeWidth={item.isActive ? 2.2 : 1.75}
              />
              <span
                className={`text-[12px] leading-[16px] whitespace-nowrap ${
                  item.isActive
                    ? `font-semibold ${item.activeColor}`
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
