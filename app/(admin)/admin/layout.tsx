'use client';

import React from 'react';
import { RoleGuard } from '@/components/shared/RoleGuard';
import AdminSidebar from '@/components/admin/AdminSidebar';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="admin">
      <div className="flex min-h-screen bg-[#f8fafc] text-[#0f172a] font-sans antialiased">
        <AdminSidebar />
        <div className="flex-1 min-h-screen flex flex-col overflow-y-auto">
          {children}
        </div>
      </div>
    </RoleGuard>
  );
}
