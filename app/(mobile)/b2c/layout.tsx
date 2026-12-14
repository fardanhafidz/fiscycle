'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { RoleGuard } from '@/components/shared/RoleGuard';
import B2CBottomNavbar from '@/components/b2c/B2CBottomNavbar';

export default function B2CLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hidesBottomNav =
    pathname.startsWith('/b2c/products/') || pathname.startsWith('/b2c/checkout');

  return (
    <RoleGuard allowedRole="b2c">
      <div className="min-h-screen bg-[#f1f5f9] flex justify-center font-sans antialiased">
        <main
          className={`w-full max-w-[390px] min-h-screen bg-[#f8fafc] border-x border-[#e2e8f0] relative shadow-[0px_4px_16px_0px_rgba(15,23,42,0.05)] ${
            hidesBottomNav ? 'pb-24' : 'pb-[80px]'
          }`}
        >
          {children}
          <B2CBottomNavbar />
        </main>
      </div>
    </RoleGuard>
  );
}
