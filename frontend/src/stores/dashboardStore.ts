import { create } from 'zustand';
import { api } from './authStore';

interface Campaign {
  id: string;
  metaCampaignId: string;
  name: string;
  objective: string;
  status: string;
  dailyBudget: number | null;
  lifetimeBudget: number | null;
  insights: any[];
}

interface AdSet {
  id: string;
  metaAdSetId: string;
  name: string;
  status: string;
  dailyBudget: number | null;
  targeting: any;
}

interface Ad {
  id: string;
  metaAdId: string;
  name: string;
  status: string;
  creative: any;
}

interface Insight {
  id: string;
  date: string;
  spend: number;
  impressions: number;
  clicks: number;
  ctr: number;
  cpc: number;
  cpm: number;
  conversions: number;
  conversionValue: number;
  roas: number;
}

interface FunnelStep {
  id: string;
  name: string;
  order: number;
  eventName: string;
  color: string;
  count: number;
  conversionRate: number;
}

interface Dashboard {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  isDefault: boolean;
  metaAccount: any;
  campaigns: Campaign[];
  funnelSteps: FunnelStep[];
  _count: {
    campaigns: number;
    adSets: number;
    ads: number;
  };
}

interface DashboardState {
  dashboards: Dashboard[];
  currentDashboard: Dashboard | null;
  loading: boolean;
  error: string | null;
  fetchDashboards: () => Promise<void>;
  fetchDashboard: (id: string) => Promise<void>;
  createDashboard: (data: any) => Promise<Dashboard>;
  updateDashboard: (id: string, data: any) => Promise<void>;
  deleteDashboard: (id: string) => Promise<void>;
  syncMetaData: (dashboardId: string) => Promise<void>;
  fetchInsights: (dashboardId: string, params?: any) => Promise<any>;
  fetchFunnel: (dashboardId: string, params?: any) => Promise<FunnelStep[]>;
  addFunnelStep: (dashboardId: string, data: any) => Promise<void>;
  updateFunnelStep: (dashboardId: string, stepId: string, data: any) => Promise<void>;
  deleteFunnelStep: (dashboardId: string, stepId: string) => Promise<void>;
  setCurrentDashboard: (dashboard: Dashboard | null) => void;
}

export const useDashboard = create<DashboardState>((set, get) => ({
  dashboards: [],
  currentDashboard: null,
  loading: false,
  error: null,

  fetchDashboards: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/dashboards');
      set({ dashboards: data.dashboards, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar dashboards', loading: false });
    }
  },

  fetchDashboard: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get(`/dashboards/${id}`);
      set({ currentDashboard: data.dashboard, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar dashboard', loading: false });
    }
  },

  createDashboard: async (dashboardData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/dashboards', dashboardData);
      set((state) => ({ dashboards: [data.dashboard, ...state.dashboards], loading: false }));
      return data.dashboard;
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao criar dashboard', loading: false });
      throw error;
    }
  },

  updateDashboard: async (id, dashboardData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.put(`/dashboards/${id}`, dashboardData);
      set((state) => ({
        dashboards: state.dashboards.map((d) => (d.id === id ? data.dashboard : d)),
        currentDashboard: state.currentDashboard?.id === id ? data.dashboard : state.currentDashboard,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao atualizar dashboard', loading: false });
      throw error;
    }
  },

  deleteDashboard: async (id) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/dashboards/${id}`);
      set((state) => ({
        dashboards: state.dashboards.filter((d) => d.id !== id),
        currentDashboard: state.currentDashboard?.id === id ? null : state.currentDashboard,
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao deletar dashboard', loading: false });
      throw error;
    }
  },

  syncMetaData: async (dashboardId) => {
    set({ loading: true, error: null });
    try {
      await api.post('/meta/sync', { dashboardId });
      await get().fetchDashboard(dashboardId);
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao sincronizar', loading: false });
      throw error;
    }
  },

  fetchInsights: async (dashboardId, params) => {
    try {
      const { data } = await api.get(`/dashboards/${dashboardId}/insights`, { params });
      return data.insights;
    } catch (error: any) {
      throw error;
    }
  },

  fetchFunnel: async (dashboardId, params) => {
    try {
      const { data } = await api.get(`/dashboards/${dashboardId}/funnel`, { params });
      return data.funnel;
    } catch (error: any) {
      throw error;
    }
  },

  addFunnelStep: async (dashboardId, stepData) => {
    try {
      const { data } = await api.post(`/dashboards/${dashboardId}/funnel`, stepData);
      set((state) => ({
        currentDashboard: state.currentDashboard
          ? {
              ...state.currentDashboard,
              funnelSteps: [...state.currentDashboard.funnelSteps, data.step].sort((a, b) => a.order - b.order)
            }
          : null
      }));
    } catch (error: any) {
      throw error;
    }
  },

  updateFunnelStep: async (dashboardId, stepId, stepData) => {
    try {
      const { data } = await api.put(`/dashboards/${dashboardId}/funnel/${stepId}`, stepData);
      set((state) => ({
        currentDashboard: state.currentDashboard
          ? {
              ...state.currentDashboard,
              funnelSteps: state.currentDashboard.funnelSteps.map((s) =>
                s.id === stepId ? data.step : s
              )
            }
          : null
      }));
    } catch (error: any) {
      throw error;
    }
  },

  deleteFunnelStep: async (dashboardId, stepId) => {
    try {
      await api.delete(`/dashboards/${dashboardId}/funnel/${stepId}`);
      set((state) => ({
        currentDashboard: state.currentDashboard
          ? {
              ...state.currentDashboard,
              funnelSteps: state.currentDashboard.funnelSteps.filter((s) => s.id !== stepId)
            }
          : null
      }));
    } catch (error: any) {
      throw error;
    }
  },

  setCurrentDashboard: (dashboard) => set({ currentDashboard: dashboard })
}));