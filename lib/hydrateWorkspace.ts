import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { useAdminStore } from '@/store/useAdminStore';

let inFlight: Promise<void> | null = null;

export async function hydrateWorkspace(force = false): Promise<void> {
  if (inFlight && !force) return inFlight;

  inFlight = (async () => {
    try {
      const res = await fetch('/api/workspace/bootstrap', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (!data?.ok) return;

      if (data.user) {
        useAuthStore.getState().setUser(data.user);
      }

      useMitraStore.getState().hydrateFromBootstrap({
        farm: data.farm,
        ponds: data.ponds,
        tasks: data.tasks,
        devices: data.devices,
        bsfBatches: data.bsfBatches,
        bsfFeedAllocations: data.bsfFeedAllocations,
        allocationOffers: data.allocationOffers,
      });

      useB2BCartStore.getState().hydrateFromBootstrap({
        orders: data.orders,
        retailCatalog: data.retailCatalog,
      });

      useWastePointStore.getState().hydrateFromBootstrap({
        wallets: data.wallets,
        contributions: data.contributions,
      });

      useAdminStore.getState().hydrateFromBootstrap({
        leads: data.leads,
        escalations: data.escalations,
        farms: data.farms,
      });

      if (data.user?.role === 'mitra' || data.user?.role === 'admin') {
        await useMitraStore.getState().loadSensorPonds();
      }
    } catch (error) {
      console.error('Gagal bootstrap workspace:', error);
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

export function clearAllStores(): void {
  useMitraStore.getState().clearMitraStore();
  useB2BCartStore.getState().clearCartStore();
  useWastePointStore.getState().clearWastePointStore();
  useAdminStore.getState().clearAdminStore();
}
