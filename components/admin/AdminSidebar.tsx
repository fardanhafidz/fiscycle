'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Users,
  Truck,
  ShieldAlert,
  BarChart3,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminStore } from '@/store/useAdminStore';
import { useMitraStore } from '@/store/useMitraStore';

export default function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, logout } = useAuthStore();
  const leads = useAdminStore((s) => s.leads);
  const escalations = useAdminStore((s) => s.escalations);
  const devices = useMitraStore((s) => s.devices);

  const pendingLeadCount = leads.filter((l) => l.stage !== 'mitra_aktif').length;
  const openEscCount = escalations.filter(
    (e) => e.status !== 'resolved' && !e.resolutionNote
  ).length;
  const onlineDevices = devices.filter((d) => d.status === 'Online').length;
  const adminName = currentUser?.name || 'Admin Operasional';
  const initials = adminName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navLinks = [
    {
      label: 'Monitoring Sistem',
      href: '/admin/dashboard',
      icon: Activity,
      isActive: pathname === '/admin' || pathname.startsWith('/admin/dashboard') || pathname.startsWith('/admin/farms'),
      badge: null as string | null,
      badgeTone: 'neutral' as 'neutral' | 'danger',
    },
    {
      label: 'Verifikasi Mitra',
      href: '/admin/leads',
      icon: Users,
      isActive: pathname.startsWith('/admin/leads'),
      badge: pendingLeadCount > 0 ? String(pendingLeadCount) : null,
      badgeTone: 'neutral' as const,
    },
    {
      label: 'Transaksi & Logistik',
      href: '/admin/supply',
      icon: Truck,
      isActive: pathname.startsWith('/admin/supply') || pathname.startsWith('/admin/waste'),
      badge: null,
      badgeTone: 'neutral' as const,
    },
    {
      label: 'Eskalasi & SLA',
      href: '/admin/escalation',
      icon: ShieldAlert,
      isActive: pathname.startsWith('/admin/escalation'),
      badge: openEscCount > 0 ? String(openEscCount) : null,
      badgeTone: 'danger' as const,
    },
    {
      label: 'Analitik Sirkular',
      href: '/admin/analytics',
      icon: BarChart3,
      isActive: pathname.startsWith('/admin/analytics'),
      badge: null,
      badgeTone: 'neutral' as const,
    },
  ];

  const handleLogout = async () => {
    await logout();
    router.push('/auth/login');
  };

  return (
    <aside className="w-[256px] shrink-0 bg-white border-r border-[#e2e8f0] h-screen sticky top-0 flex flex-col justify-between p-4 select-none">
      {/* Top: Brand + Nav */}
      <div className="flex flex-col gap-6">
        <Link href="/admin/dashboard" className="flex items-center">
          <Image
            src="/images/desktop-brand-logo.png"
            alt="Fiscycle"
            width={118}
            height={49}
            className="h-[44px] w-auto object-contain"
            priority
          />
        </Link>

        <nav aria-label="Navigasi Admin" className="flex flex-col gap-1">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-[12px] transition-colors ${
                  link.isActive
                    ? 'bg-[#ebf5fa] text-[#0c6b98] font-semibold text-[14px]'
                    : 'text-[#64748b] hover:bg-[#f8fafc] hover:text-[#0f172a] font-normal text-[13px]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="size-[18px] shrink-0" />
                  <span className="truncate">{link.label}</span>
                </span>
                {link.badge && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium text-[#0f172a] ${
                      link.badgeTone === 'danger' ? 'bg-[#fee2e2]' : 'bg-[#f1f5f9]'
                    }`}
                  >
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom: QA Pipeline Card + Operator Profile */}
      <div className="flex flex-col gap-3">
        <div className="bg-[#e6f7f4] rounded-[12px] p-3 flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#0d9488]" />
            <span className="text-[11px] font-medium text-[#0f172a] leading-[16px]">
              QA Pipeline Aktif
            </span>
          </div>
          <p className="text-[11px] font-medium text-[#0f172a] leading-[16px]">
            {onlineDevices}/{devices.length} sensor online
          </p>
        </div>

        <div className="border-t border-[#e2e8f0] pt-2.5 px-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="size-8 rounded-full bg-[#0c6b98] text-white flex items-center justify-center font-medium text-[11px] shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[#0f172a] truncate leading-[18px]">
                {adminName}
              </p>
              <p className="text-[11px] font-medium text-[#64748b] truncate leading-[16px]">
                Operations Lead
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              className="p-1.5 rounded-lg text-[#64748b] hover:bg-[#fee2e2] hover:text-[#dc2626] transition-colors cursor-pointer"
            >
              <LogOut className="size-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
