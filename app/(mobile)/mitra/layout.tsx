'use client';

import React, { Suspense, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { RoleGuard } from '@/components/shared/RoleGuard';
import { MitraBottomNavbar } from '@/components/mitra/MitraBottomNavbar';

export default function MitraLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isOnboarding = pathname.startsWith('/mitra/onboarding');
  const isRootTab =
    pathname === '/mitra/dashboard' ||
    pathname === '/mitra' ||
    pathname === '/mitra/ponds';

  useEffect(() => {
    if (pathname === '/mitra') {
      router.replace('/mitra/dashboard');
    }
  }, [pathname, router]);

  return (
    <RoleGuard allowedRole="mitra" allowUnonboardedMitra={isOnboarding}>
      <div className="min-h-screen bg-[#f1f5f9] flex justify-center">
        <div
          className={`w-full max-w-[390px] bg-[#f8fafc] min-h-screen flex flex-col relative shadow-[0px_4px_16px_0px_rgba(15,23,42,0.05)] border-x border-[#e2e8f0] ${
            isRootTab ? 'pb-[64px]' : ''
          }`}
        >
          <main className="flex-1 flex flex-col">
            <Suspense fallback={null}>{children}</Suspense>
          </main>
          {isRootTab && (
            <Suspense fallback={null}>
              <MitraBottomNavbar />
            </Suspense>
          )}
        </div>
      </div>
    </RoleGuard>
  );
}
