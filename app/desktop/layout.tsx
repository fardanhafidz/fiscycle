'use client';

import React from 'react';
import { RoleGuard } from '@/components/shared/RoleGuard';
import DesktopSidebar from '@/components/desktop/DesktopSidebar';

export default function DesktopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="mitra">
      <div className="bg-[#f3f9fc] flex min-h-screen text-[#173251] font-sans antialiased overflow-x-hidden">
        <DesktopSidebar />
        <main className="flex-1 min-h-screen overflow-y-auto">{children}</main>
      </div>
    </RoleGuard>
  );
}
