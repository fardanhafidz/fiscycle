'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { RoleGuard } from '@/components/shared/RoleGuard';
import B2CBottomNavbar, {
  shouldHideB2CBottomNav,
} from '@/components/b2c/B2CBottomNavbar';

export default function B2CLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hidesBottomNav = shouldHideB2CBottomNav(pathname);

  return (
    <RoleGuard allowedRole="b2c">
      <div className="min-h-screen bg-[#f1f5f9] flex justify-center font-sans antialiased">
        <main
          className={`w-full max-w-[390px] min-h-screen bg-[#f8fafc] border-x border-[#e8eef3] relative shadow-[0px_4px_16px_0px_rgba(15,23,42,0.05)] ${
            hidesBottomNav ? 'pb-0' : 'pb-[82px]'
          }`}
        >
          {children}
          <B2CBottomNavbar />
        </main>
      </div>
    </RoleGuard>
  );
}
