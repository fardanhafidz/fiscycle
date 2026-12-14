'use client';

import React from 'react';
import { RoleGuard } from '@/components/shared/RoleGuard';
import B2BBottomNavbar from '@/components/b2b/B2BBottomNavbar';

export default function B2BLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="b2b">
      <div className="min-h-screen bg-[#f1f5f9] flex justify-center font-sans antialiased">
        <main className="w-full max-w-[390px] min-h-screen bg-[#f8fafc] border-x border-[#e2e8f0] pb-[80px] relative shadow-[0px_4px_16px_0px_rgba(15,23,42,0.05)]">
          {children}
          <B2BBottomNavbar />
        </main>
      </div>
    </RoleGuard>
  );
}
