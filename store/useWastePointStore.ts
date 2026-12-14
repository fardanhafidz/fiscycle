import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  CircularWallet,
  WasteContribution,
  WasteCategory,
  QualityGrade,
} from '@/lib/types';
import { POINTS_PER_KG, POINT_VALUE_IDR } from '@/lib/constants';
import { persistStorage, storageKey } from './storage';
import { useMitraStore } from './useMitraStore';

export interface SubmitWastePayload {
  contributorUserId: string;
  contributorName: string;
  contributorRole: 'b2b' | 'b2c' | 'mitra';
  category: WasteCategory;
  categoryLabel: string;
  estimatedKg: number;
  pickupDate: string;
  pickupSlot: string;
  pickupAddress: string;
  photoUrl?: string;
}

export interface WastePointStoreState {
  wallets: Record<string, CircularWallet>;
  contributions: WasteContribution[];
  readonly pointsPerKg: 10;
  readonly pointValueIdr: 100;

  // Actions
  hydrateFromBootstrap: (data: {
    wallets?: Record<string, CircularWallet>;
    contributions?: WasteContribution[];
  }) => void;
  refreshWalletFromBootstrap: () => Promise<void>;
  getWalletByUserId: (userId: string) => CircularWallet | undefined;
  submitWaste: (payload: SubmitWastePayload) => Promise<WasteContribution>;
  verifyWaste: (
    contributionId: string,
    actualKg: number,
    qualityGrade: QualityGrade,
    targetBsfBatchId: string
  ) => Promise<void>;
  rejectWaste: (contributionId: string, reason: string) => Promise<void>;
  clearWastePointStore: () => void;
}

export const useWastePointStore = create<WastePointStoreState>()(
  persist(
    (set, get) => ({
      wallets: {},
      contributions: [],
      pointsPerKg: POINTS_PER_KG as 10,
      pointValueIdr: POINT_VALUE_IDR as 100,

      hydrateFromBootstrap: (data) =>
        set({
          wallets: data.wallets ?? {},
          contributions: data.contributions ?? [],
        }),

      refreshWalletFromBootstrap: async () => {
        try {
          const res = await fetch('/api/workspace/bootstrap', { cache: 'no-store' });
          if (!res.ok) return;
          const data = await res.json();
          if (data?.wallets) {
            set({ wallets: data.wallets, contributions: data.contributions ?? get().contributions });
          }
        } catch {
          // ignore
        }
      },

      getWalletByUserId: (userId: string) => {
        const { wallets } = get();
        return Object.values(wallets).find((w) => w.userId === userId);
      },

      submitWaste: async (payload: SubmitWastePayload) => {
        const res = await fetch('/api/waste', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data?.contribution) {
          throw new Error(data?.error || 'Gagal mencatat setoran limbah');
        }
        set((state) => ({
          contributions: [data.contribution, ...state.contributions],
        }));
        return data.contribution as WasteContribution;
      },

      verifyWaste: async (contributionId, actualKg, qualityGrade, targetBsfBatchId) => {
        const res = await fetch(`/api/waste/${contributionId}/verify`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ actualKg, qualityGrade, targetBsfBatchId }),
        });
        const data = await res.json();
        if (!res.ok || !data?.contribution) {
          throw new Error(data?.error || 'Gagal memverifikasi limbah');
        }

        set((state) => ({
          contributions: state.contributions.map((c) =>
            c.id === contributionId ? data.contribution : c
          ),
        }));

        useMitraStore
          .getState()
          .linkVerifiedWasteToBsf(targetBsfBatchId, contributionId, actualKg);

        await get().refreshWalletFromBootstrap();
      },

      rejectWaste: async (contributionId, reason) => {
        const res = await fetch(`/api/waste/${contributionId}/reject`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason }),
        });
        const data = await res.json();
        if (!res.ok || !data?.contribution) {
          throw new Error(data?.error || 'Gagal menolak setoran limbah');
        }
        set((state) => ({
          contributions: state.contributions.map((c) =>
            c.id === contributionId ? data.contribution : c
          ),
        }));
      },

      clearWastePointStore: () =>
        set({
          wallets: {},
          contributions: [],
        }),
    }),
    {
      name: storageKey('waste'),
      storage: persistStorage,
    }
  )
);
