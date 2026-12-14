import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Farm,
  Pond,
  FarmTask,
  IoTDevice,
  BsfBatch,
  BsfFeedAllocation,
  SupplyAllocationOffer,
} from '@/lib/types';
import { fetchSensorPonds } from '@/lib/sensorPonds';
import { persistStorage, storageKey } from './storage';
import { useB2BCartStore } from './useB2BCartStore';

const EMPTY_FARM: Farm = {
  id: '',
  partnerToken: '',
  name: 'Tambak Mitra',
  ownerUserId: '',
  city: '',
  province: '',
  totalAreaM2: 0,
  sensorLastSyncedText: 'Memuat...',
};

export interface MitraStoreState {
  farm: Farm;
  ponds: Pond[];
  tasks: FarmTask[];
  devices: IoTDevice[];
  bsfBatches: BsfBatch[];
  bsfFeedAllocations: BsfFeedAllocation[];
  allocationOffers: SupplyAllocationOffer[];
  hydratedFromServer: boolean;

  // Actions
  hydrateFromBootstrap: (data: {
    farm?: Farm | null;
    ponds?: Pond[];
    tasks?: FarmTask[];
    devices?: IoTDevice[];
    bsfBatches?: BsfBatch[];
    bsfFeedAllocations?: BsfFeedAllocation[];
    allocationOffers?: SupplyAllocationOffer[];
  }) => void;
  loadSensorPonds: () => Promise<void>;
  getPondSummaryCounts: () => {
    total: number;
    baik: number;
    perhatian: number;
    kritis: number;
  };
  resolvePondAlert: (pondId: string) => void;
  updatePond: (pondId: string, patch: Partial<Pond> & Record<string, unknown>) => Promise<void>;
  toggleTaskCompleted: (taskId: string) => void;
  logFeedForPond: (pondId: string, feedKg: number, feedType?: string, notes?: string) => Promise<void>;
  createBsfBatch: (input: { biopondCode: string; organicInputTotalKg: number }) => Promise<BsfBatch>;
  addPondDuringOnboarding: (
    pond: Omit<Pond, 'id' | 'telemetry' | 'telemetryHistory' | 'harvest' | 'feed'> & {
      sourceType?: 'supabase' | 'firebase' | 'manual';
      endpointUrl?: string;
      targetResource?: string;
      sourcePoolId?: string;
      authToken?: string;
    }
  ) => Promise<Pond>;
  linkVerifiedWasteToBsf: (batchId: string, contributionId: string, addedKg: number) => void;
  allocateBsfToPond: (batchId: string, pondId: string, maggotKg: number) => Promise<void>;
  calibrateDevice: (deviceId: string) => Promise<void>;
  receiveAllocationOffer: (offer: SupplyAllocationOffer) => void;
  respondToAllocation: (offerId: string, accept: boolean) => Promise<void>;
  clearMitraStore: () => void;
}

export const useMitraStore = create<MitraStoreState>()(
  persist(
    (set, get) => ({
      farm: EMPTY_FARM,
      ponds: [],
      tasks: [],
      devices: [],
      bsfBatches: [],
      bsfFeedAllocations: [],
      allocationOffers: [],
      hydratedFromServer: false,

      hydrateFromBootstrap: (data) =>
        set((state) => {
          const serverPonds = data.ponds ?? [];
          const prevById = new Map(state.ponds.map((p) => [p.id, p]));
          const mergedPonds = serverPonds.map((sp) => {
            const prev = prevById.get(sp.id);
            if (!prev || prev.telemetry.recordedAt === '') return sp;
            return {
              ...sp,
              status: prev.status,
              telemetry: prev.telemetry,
              telemetryHistory: prev.telemetryHistory.length ? prev.telemetryHistory : sp.telemetryHistory,
              sensor: prev.sensor ?? sp.sensor,
            };
          });
          return {
            farm: data.farm ?? state.farm,
            ponds: mergedPonds,
            tasks: data.tasks ?? [],
            devices: data.devices ?? [],
            bsfBatches: data.bsfBatches ?? [],
            bsfFeedAllocations: data.bsfFeedAllocations ?? [],
            allocationOffers: data.allocationOffers ?? [],
            hydratedFromServer: true,
          };
        }),

      loadSensorPonds: async () => {
        try {
          const remote = await fetchSensorPonds(get().ponds);
          set({ ponds: remote });
        } catch (error) {
          console.error('Gagal memuat kolam sensor', error);
        }
      },

      getPondSummaryCounts: () => {
        const { ponds } = get();
        let baik = 0;
        let perhatian = 0;
        let kritis = 0;
        for (const pond of ponds) {
          if (pond.status === 'Baik') baik += 1;
          else if (pond.status === 'Perhatian') perhatian += 1;
          else if (pond.status === 'Kritis') kritis += 1;
        }
        return { total: ponds.length, baik, perhatian, kritis };
      },

      resolvePondAlert: (pondId) => {
        set((state) => ({
          ponds: state.ponds.map((p) =>
            p.id === pondId
              ? {
                  ...p,
                  activeInsight: p.activeInsight ? { ...p.activeInsight, resolved: true } : undefined,
                  status: 'Baik',
                }
              : p
          ),
          tasks: state.tasks.map((t) =>
            t.pondId === pondId && t.category === 'Kualitas Air' ? { ...t, completed: true } : t
          ),
        }));
        fetch(`/api/ponds/${pondId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resolveAlert: true }),
        }).catch(() => {});
      },

      updatePond: async (pondId, patch) => {
        const res = await fetch(`/api/ponds/${pondId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(patch),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Gagal memperbarui kolam');
        set((state) => ({
          ponds: state.ponds.map((p) =>
            p.id === pondId
              ? {
                  ...data.pond,
                  status: p.status,
                  telemetry: p.telemetry,
                  telemetryHistory: p.telemetryHistory,
                  sensor: p.sensor,
                }
              : p
          ),
        }));
      },

      toggleTaskCompleted: (taskId) => {
        const target = get().tasks.find((t) => t.id === taskId);
        const nextVal = target ? !target.completed : true;
        set((state) => ({
          tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, completed: nextVal } : t)),
        }));
        fetch(`/api/tasks/${taskId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ completed: nextVal }),
        }).catch(() => {});
      },

      logFeedForPond: async (pondId, feedKg, feedType, notes) => {
        const res = await fetch(`/api/ponds/${pondId}/feed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ feedKg, feedType, notes }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Gagal mencatat pakan');
        set((state) => ({
          ponds: state.ponds.map((p) =>
            p.id === pondId
              ? {
                  ...p,
                  feed: {
                    ...p.feed,
                    realizedTodayKg: data.realizedTodayKg,
                  },
                }
              : p
          ),
        }));
      },

      createBsfBatch: async (input) => {
        const res = await fetch('/api/bsf/batches', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok || !data?.batch) throw new Error(data?.error || 'Gagal membuat batch BSF');
        set((state) => ({ bsfBatches: [data.batch, ...state.bsfBatches] }));
        return data.batch as BsfBatch;
      },

      addPondDuringOnboarding: async (pondData) => {
        const res = await fetch('/api/ponds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(pondData),
        });
        const data = await res.json();
        if (!res.ok || !data?.pond) throw new Error(data?.error || 'Gagal menambah kolam');
        set((state) => ({ ponds: [...state.ponds, data.pond] }));
        return data.pond as Pond;
      },

      linkVerifiedWasteToBsf: (batchId, contributionId, addedKg) =>
        set((state) => ({
          bsfBatches: state.bsfBatches.map((b) => {
            if (b.id !== batchId) return b;
            const sourceIds = b.sourceContributionIds.includes(contributionId)
              ? b.sourceContributionIds
              : [...b.sourceContributionIds, contributionId];
            return {
              ...b,
              organicInputTotalKg: b.organicInputTotalKg + addedKg,
              sourceContributionIds: sourceIds,
            };
          }),
        })),

      allocateBsfToPond: async (batchId, pondId, maggotKg) => {
        const res = await fetch('/api/bsf/allocate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ batchId, pondId, maggotKg }),
        });
        const data = await res.json();
        if (!res.ok || !data?.allocation) throw new Error(data?.error || 'Gagal alokasi maggot');
        set((state) => ({
          bsfBatches: state.bsfBatches.map((b) =>
            b.id === batchId ? { ...b, allocatedToFeedKg: b.allocatedToFeedKg + maggotKg } : b
          ),
          ponds: state.ponds.map((p) =>
            p.id === pondId
              ? {
                  ...p,
                  feed: {
                    ...p.feed,
                    bsfMaggotSharePct: Math.min(100, p.feed.bsfMaggotSharePct + 10),
                  },
                }
              : p
          ),
          bsfFeedAllocations: [data.allocation, ...state.bsfFeedAllocations],
        }));
      },

      calibrateDevice: async (deviceId) => {
        const res = await fetch(`/api/devices/${deviceId}/calibrate`, { method: 'POST' });
        const data = await res.json();
        if (!res.ok || !data?.device) throw new Error(data?.error || 'Kalibrasi gagal');
        set((state) => ({
          devices: state.devices.map((d) => (d.id === deviceId ? data.device : d)),
        }));
      },

      receiveAllocationOffer: (offer) =>
        set((state) => {
          if (state.allocationOffers.some((o) => o.id === offer.id)) return state;
          return { allocationOffers: [offer, ...state.allocationOffers] };
        }),

      respondToAllocation: async (offerId, accept) => {
        const res = await fetch(`/api/allocations/${offerId}/respond`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ accept }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Gagal merespons penawaran');

        const offer = get().allocationOffers.find((o) => o.id === offerId);
        set((state) => ({
          allocationOffers: state.allocationOffers.map((o) =>
            o.id === offerId ? { ...o, status: accept ? 'Diterima' : 'Ditolak' } : o
          ),
        }));
        if (offer) {
          useB2BCartStore
            .getState()
            .updateOrderStatus(offer.orderId, accept ? 'Menunggu Panen' : 'Menunggu Alokasi');
        }
      },

      clearMitraStore: () =>
        set({
          farm: EMPTY_FARM,
          ponds: [],
          tasks: [],
          devices: [],
          bsfBatches: [],
          bsfFeedAllocations: [],
          allocationOffers: [],
          hydratedFromServer: false,
        }),
    }),
    {
      name: storageKey('mitra'),
      storage: persistStorage,
    }
  )
);
