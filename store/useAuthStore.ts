import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Role, RegisterDraft } from '@/lib/types';
import { getHomeRouteForUser } from '@/lib/routing';
import { persistStorage, storageKey } from './storage';

export interface AuthStoreState {
  currentUser: User | null;
  registerDraft: RegisterDraft | null;
  pendingMitraToken: string | null;
  pendingMitraContact: string | null;

  // Actions
  setUser: (user: User | null) => void;
  signInServerUser: (account: User) => string;
  refreshSession: () => Promise<User | null>;
  setRegisterDraft: (draft: RegisterDraft | null) => void;
  setPendingMitraVerification: (token: string, contact: string) => void;
  completeRegistrationWithRole: (role: Role) => Promise<{
    user: User;
    redirectTo: string;
  }>;
  completeMitraOnboarding: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthStoreState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      registerDraft: null,
      pendingMitraToken: null,
      pendingMitraContact: null,

      setUser: (user) => set({ currentUser: user }),

      signInServerUser: (account) => {
        const user: User = { ...account, serverAccount: true };
        set({ currentUser: user });
        return getHomeRouteForUser(user);
      },

      refreshSession: async () => {
        try {
          const res = await fetch('/api/auth/me', { cache: 'no-store' });
          if (!res.ok) {
            set({ currentUser: null });
            return null;
          }
          const data = await res.json();
          if (data?.user) {
            set({ currentUser: data.user });
            return data.user as User;
          }
          set({ currentUser: null });
          return null;
        } catch {
          return get().currentUser;
        }
      },

      setRegisterDraft: (draft) => set({ registerDraft: draft }),

      setPendingMitraVerification: (token, contact) =>
        set({ pendingMitraToken: token, pendingMitraContact: contact }),

      completeRegistrationWithRole: async (role: Role) => {
        const { registerDraft } = get();
        if (!registerDraft) {
          throw new Error('Data pendaftaran tidak ditemukan');
        }

        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: registerDraft.name,
            organizationName: registerDraft.organizationName,
            email: registerDraft.email,
            phone: registerDraft.phone,
            password: registerDraft.password,
            role,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data?.user) {
          throw new Error(data?.error || 'Gagal menyelesaikan pendaftaran');
        }

        const user = data.user as User;
        set({ currentUser: user, registerDraft: null });
        return { user, redirectTo: getHomeRouteForUser(user) };
      },

      completeMitraOnboarding: async () => {
        try {
          await fetch('/api/mitra/onboarding', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ step: 'activate' }),
          });
        } catch {
          // ignore network hiccup, state updated below
        }
        const cur = get().currentUser;
        if (cur) {
          set({
            currentUser: {
              ...cur,
              partnerTokenVerified: true,
              onboardingCompleted: true,
            },
          });
        }
      },

      logout: async () => {
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
        } catch {
          // ignore
        }
        set({
          currentUser: null,
          registerDraft: null,
          pendingMitraToken: null,
          pendingMitraContact: null,
        });
      },
    }),
    {
      name: storageKey('auth'),
      storage: persistStorage,
    }
  )
);
