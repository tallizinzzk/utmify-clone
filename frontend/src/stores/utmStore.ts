import { create } from 'zustand';
import { api } from './authStore';

interface UTMLink {
  id: string;
  dashboardId: string;
  baseUrl: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  utmContent: string | null;
  utmTerm: string | null;
  shortCode: string;
  fullUrl: string;
  clicks: number;
  createdAt: string;
}

interface UTMLinkStats {
  totalClicks: number;
  recentClicks: any[];
  byDay: Record<string, number>;
  byReferrer: Record<string, number>;
}

interface UTMState {
  links: UTMLink[];
  currentLink: UTMLink | null;
  stats: UTMLinkStats | null;
  loading: boolean;
  error: string | null;
  fetchLinks: (dashboardId: string) => Promise<void>;
  fetchLink: (id: string) => Promise<void>;
  createLink: (data: any) => Promise<UTMLink>;
  updateLink: (id: string, data: any) => Promise<void>;
  deleteLink: (id: string) => Promise<void>;
  fetchLinkStats: (id: string) => Promise<void>;
}

export const useUTM = create<UTMState>((set, get) => ({
  links: [],
  currentLink: null,
  stats: null,
  loading: false,
  error: null,

  fetchLinks: async (dashboardId) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/utm', { params: { dashboardId } });
      set({ links: data.links, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar links', loading: false });
    }
  },

  fetchLink: async (id) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get(`/utm/${id}`);
      set({ currentLink: data.link, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar link', loading: false });
    }
  },

  createLink: async (linkData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/utm', linkData);
      set((state) => ({ links: [data.link, ...state.links], loading: false }));
      return data.link;
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao criar link', loading: false });
      throw error;
    }
  },

  updateLink: async (id, linkData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.put(`/utm/${id}`, linkData);
      set((state) => ({
        links: state.links.map((l) => (l.id === id ? data.link : l)),
        currentLink: state.currentLink?.id === id ? data.link : state.currentLink,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao atualizar link', loading: false });
      throw error;
    }
  },

  deleteLink: async (id) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/utm/${id}`);
      set((state) => ({
        links: state.links.filter((l) => l.id !== id),
        currentLink: state.currentLink?.id === id ? null : state.currentLink,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao deletar link', loading: false });
      throw error;
    }
  },

  fetchLinkStats: async (id) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get(`/utm/${id}/stats`);
      set({ stats: data, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar estatísticas', loading: false });
    }
  }
}));