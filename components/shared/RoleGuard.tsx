'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useHydrated } from '@/hooks/useHydrated';
import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';
import { hydrateWorkspace } from '@/lib/hydrateWorkspace';
import { getHomeRouteForUser } from '@/lib/routing';
import { isSeededDemoAccount } from '@/lib/seededAccount';
import type { Role } from '@/lib/types';
import { WorkspaceSkeleton } from './WorkspaceSkeleton';

interface RoleGuardProps {
  allowedRole: Role;
  children: React.ReactNode;
  allowUnonboardedMitra?: boolean;
}

export function RoleGuard({
  allowedRole,
  children,
  allowUnonboardedMitra = false,
}: RoleGuardProps) {
  const hydrated = useHydrated();
  const pathname = usePathname();
  const router = useRouter();
  const currentUser = useAuthStore((s) => s.currentUser);
  const refreshSession = useAuthStore((s) => s.refreshSession);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    let active = true;

    (async () => {
      const serverUser = await refreshSession();
      if (!active) return;

      if (!serverUser) {
        router.replace(`/auth/login?next=${encodeURIComponent(pathname)}`);
        return;
      }

      if (serverUser.role !== allowedRole) {
        router.replace(getHomeRouteForUser(serverUser));
        return;
      }

      if (
        allowedRole === 'mitra' &&
        !allowUnonboardedMitra &&
        (!serverUser.partnerTokenVerified || !serverUser.onboardingCompleted) &&
        !pathname.startsWith('/mitra/onboarding')
      ) {
        router.replace(getHomeRouteForUser(serverUser));
        return;
      }

      await hydrateWorkspace();
      if (active) setVerified(true);
    })();

    return () => {
      active = false;
    };
  }, [hydrated, allowedRole, allowUnonboardedMitra, pathname, refreshSession, router]);

  useEffect(() => {
    if (!verified) return;
    if (allowedRole !== 'mitra' && allowedRole !== 'admin') return;
    const pollIntervalMs = isSeededDemoAccount(currentUser) ? 15_000 : 30_000;
    const timer = setInterval(() => {
      useMitraStore.getState().loadSensorPonds();
    }, pollIntervalMs);
    return () => clearInterval(timer);
  }, [verified, allowedRole, currentUser]);

  if (!hydrated || !verified || !currentUser || currentUser.role !== allowedRole) {
    return <WorkspaceSkeleton />;
  }

  return <>{children}</>;
}

export default RoleGuard;
