import { create } from 'zustand';
import { api } from './authStore';

interface MetaAccount {
  id: string;
  metaAccountId: string;
  name: string;
  currency: string;
  timezone: string;
  isConnected: boolean;
  lastSyncAt: string | null;
}

interface MetaObject {
  id: string;
  metaObjectId: string;
  name: string;
  level: 'campaign' | 'adset' | 'ad';
  status: string;
  dailyBudget?: number;
  lifetimeBudget?: number;
  objective?: string;
  targeting?: any;
  creative?: any;
}

interface MetaState {
  accounts: MetaAccount[];
  objects: MetaObject[];
  loading: boolean;
  error: string | null;
  fetchAccounts: () => Promise<void>;
  connectAccount: (data: any) => Promise<void>;
  disconnectAccount: (id: string) => Promise<void>;
  searchObjects: (dashboardId: string, level: string, filters?: any) => Promise<MetaObject[]>;
  syncDashboard: (dashboardId: string, dateRange?: any) => Promise<void>;
  updateBudgets: (data: any) => Promise<any>;
  duplicateObjects: (data: any) => Promise<any>;
  deleteObjects: (data: any) => Promise<any>;
}

export const useMeta = create<MetaState>((set, get) => ({
  accounts: [],
  objects: [],
  loading: false,
  error: null,

  fetchAccounts: async () => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/meta/accounts');
      set({ accounts: data.accounts, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar contas', loading: false });
    }
  },

  connectAccount: async (accountData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/meta/accounts', accountData);
      set((state) => ({ accounts: [data.account, ...state.accounts], loading: false }));
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao conectar conta', loading: false });
      throw error;
    }
  },

  disconnectAccount: async (id) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/meta/accounts/${id}`);
      set((state) => ({
        accounts: state.accounts.filter((a) => a.id !== id),
        loading: false
      }));
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao desconectar conta', loading: false });
      throw error;
    }
  },

  searchObjects: async (dashboardId, level, filters = {}) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/meta/search-objects', { dashboardId, level, ...filters });
      set({ objects: data.objects, loading: false });
      return data.objects;
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao buscar objetos', loading: false });
      throw error;
    }
  },

  syncDashboard: async (dashboardId, dateRange) => {
    set({ loading: true, error: null });
    try {
      await api.post('/meta/sync', { dashboardId, dateRange });
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao sincronizar', loading: false });
      throw error;
    }
  },

  updateBudgets: async (budgetData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.put('/meta/objects/budget', budgetData);
      set({ loading: false });
      return data.results;
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao atualizar orçamentos', loading: false });
      throw error;
    }
  },

  duplicateObjects: async (dupData) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.post('/meta/objects/duplicate', dupData);
      set({ loading: false });
      return data.data;
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao duplicar objetos', loading: false });
      throw error;
    }
  },

  deleteObjects: async (delData) => {
    set({ loading: true, error: null });
    try {
      await api.delete('/meta/objects', { data: delData });
      set({ loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao deletar objetos', loading: false });
      throw error;
    }
  }
}));