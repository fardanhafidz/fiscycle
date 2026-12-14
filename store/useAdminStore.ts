import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Lead,
  LeadStage,
  FishSpecies,
  AllocationInput,
  SupplyAllocationOffer,
  EscalationTicket,
  Farm,
} from '@/lib/types';
import { persistStorage, storageKey } from './storage';
import { useMitraStore } from './useMitraStore';
import { useB2BCartStore } from './useB2BCartStore';

export interface CreateLeadPayload {
  ownerName: string;
  farmName: string;
  city: string;
  province: string;
  phone: string;
  email: string;
  areaM2: number;
  pondCount: number;
  primarySpecies: FishSpecies;
}

export interface AdminStoreState {
  leads: Lead[];
  escalations: EscalationTicket[];
  farms: Farm[];
  selectedLeadId: string | null;
  selectedOrderIdForAllocation: string | null;

  // Actions
  hydrateFromBootstrap: (data: {
    leads?: Lead[];
    escalations?: EscalationTicket[];
    farms?: Farm[];
  }) => void;
  selectLead: (leadId: string | null) => void;
  selectOrderForAllocation: (orderId: string | null) => void;
  createLeadFromApplication: (payload: CreateLeadPayload) => Promise<Lead>;
  advanceLeadStage: (leadId: string, nextStage: LeadStage) => Promise<string | undefined>;
  approveSupplyAllocation: (
    orderId: string,
    allocations: AllocationInput[]
  ) => Promise<SupplyAllocationOffer[]>;
  resolveEscalation: (ticketId: string, resolutionNote: string) => Promise<void>;
  clearAdminStore: () => void;
}

export const useAdminStore = create<AdminStoreState>()(
  persist(
    (set, get) => ({
      leads: [],
      escalations: [],
      farms: [],
      selectedLeadId: null,
      selectedOrderIdForAllocation: null,

      hydrateFromBootstrap: (data) =>
        set((state) => {
          const leads = data.leads ?? [];
          return {
            leads,
            escalations: data.escalations ?? [],
            farms: data.farms ?? [],
            selectedLeadId:
              state.selectedLeadId && leads.some((l) => l.id === state.selectedLeadId)
                ? state.selectedLeadId
                : (leads[0]?.id ?? null),
          };
        }),

      selectLead: (leadId) => set({ selectedLeadId: leadId }),
      selectOrderForAllocation: (orderId) => set({ selectedOrderIdForAllocation: orderId }),

      createLeadFromApplication: async (payload) => {
        const res = await fetch('/api/admin/leads', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || !data?.lead) throw new Error(data?.error || 'Gagal menambah prospek');
        set((state) => ({
          leads: [data.lead, ...state.leads],
          selectedLeadId: data.lead.id,
        }));
        return data.lead as Lead;
      },

      advanceLeadStage: async (leadId, nextStage) => {
        const res = await fetch(`/api/admin/leads/${leadId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ nextStage }),
        });
        const data = await res.json();
        if (!res.ok || !data?.lead) throw new Error(data?.error || 'Gagal memperbarui tahap prospek');

        set((state) => ({
          leads: state.leads.map((l) => (l.id === leadId ? data.lead : l)),
        }));
        return data.issuedToken as string | undefined;
      },

      approveSupplyAllocation: async (orderId, allocations) => {
        const res = await fetch('/api/allocations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId, allocations }),
        });
        const data = await res.json();
        if (!res.ok || !Array.isArray(data?.offers)) {
          throw new Error(data?.error || 'Gagal mengalokasikan pasokan');
        }

        const createdOffers = data.offers as SupplyAllocationOffer[];
        for (const offer of createdOffers) {
          useMitraStore.getState().receiveAllocationOffer(offer);
          useB2BCartStore.getState().updateOrderStatus(orderId, 'Dialokasikan', offer.id);
        }
        return createdOffers;
      },

      resolveEscalation: async (ticketId, resolutionNote) => {
        const res = await fetch(`/api/admin/escalations/${ticketId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'Selesai', resolutionNote }),
        });
        const data = await res.json();
        if (!res.ok || !data?.ticket) throw new Error(data?.error || 'Gagal menyelesaikan tiket');
        set((state) => ({
          escalations: state.escalations.map((t) => (t.id === ticketId ? data.ticket : t)),
        }));
      },

      clearAdminStore: () =>
        set({
          leads: [],
          escalations: [],
          farms: [],
          selectedLeadId: null,
          selectedOrderIdForAllocation: null,
        }),
    }),
    {
      name: storageKey('admin'),
      storage: persistStorage,
    }
  )
);
