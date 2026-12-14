'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/useAuthStore';
import { getHomeRouteForUser } from '@/lib/routing';

/**
 * Mengarahkan pengguna yang sudah memiliki sesi cookie valid langsung ke
 * workspace role-nya saat membuka root `/` atau ikon PWA terpasang.
 */
export function PwaAutoResume() {
  const router = useRouter();
  const refreshSession = useAuthStore((s) => s.refreshSession);

  useEffect(() => {
    let active = true;
    refreshSession().then((user) => {
      if (!active || !user) return;
      router.replace(getHomeRouteForUser(user));
    });
    return () => {
      active = false;
    };
  }, [refreshSession, router]);

  return null;
}
