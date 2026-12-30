import { create } from 'zustand';
import { api } from './authStore';

interface TrackingEvent {
  id: string;
  eventName: string;
  eventData: any;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  utmContent: string | null;
  utmTerm: string | null;
  referrer: string | null;
  userAgent: string | null;
  ip: string | null;
  timestamp: string;
}

interface TrackingStats {
  total: number;
  byEvent: Record<string, number>;
  byUtmSource: Record<string, number>;
  byUtmMedium: Record<string, number>;
  byUtmCampaign: Record<string, number>;
  byHour: Record<string, number>;
  byDay: Record<string, number>;
}

interface RealtimeData {
  activeUsers: number;
  eventsLast5Min: number;
  recentEvents: TrackingEvent[];
}

interface TrackingState {
  events: TrackingEvent[];
  stats: TrackingStats | null;
  realtime: RealtimeData | null;
  loading: boolean;
  error: string | null;
  trackEvent: (data: any) => Promise<void>;
  batchTrack: (events: any[]) => Promise<void>;
  fetchEvents: (params: any) => Promise<void>;
  fetchStats: (dashboardId: string, params?: any) => Promise<void>;
  fetchRealtime: (dashboardId: string) => Promise<void>;
}

export const useTracking = create<TrackingState>((set, get) => ({
  events: [],
  stats: null,
  realtime: null,
  loading: false,
  error: null,

  trackEvent: async (eventData) => {
    try {
      await api.post('/tracking/event', eventData);
    } catch (error) {
      console.error('Erro ao rastrear evento:', error);
    }
  },

  batchTrack: async (events) => {
    try {
      await api.post('/tracking/batch', { events });
    } catch (error) {
      console.error('Erro ao rastrear eventos em lote:', error);
    }
  },

  fetchEvents: async (params) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/tracking/events', { params });
      set({ events: data.events, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar eventos', loading: false });
    }
  },

  fetchStats: async (dashboardId, params = {}) => {
    set({ loading: true, error: null });
    try {
      const { data } = await api.get('/tracking/stats', { params: { dashboardId, ...params } });
      set({ stats: data, loading: false });
    } catch (error: any) {
      set({ error: error.response?.data?.error || 'Erro ao carregar estatísticas', loading: false });
    }
  },

  fetchRealtime: async (dashboardId) => {
    try {
      const { data } = await api.get('/tracking/realtime', { params: { dashboardId } });
      set({ realtime: data });
    } catch (error) {
      console.error('Erro ao carregar tempo real:', error);
    }
  }
}));