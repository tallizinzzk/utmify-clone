import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useUTM } from '../stores/utmStore';
import { useDashboard } from '../stores/dashboardStore';
import { format } from 'date-fns';
import {
  Plus, Copy, ExternalLink, Trash2, Edit, BarChart2, Link2,
  Search, Filter, Download, ChevronLeft, ChevronRight
} from 'lucide-react';

export default function UTMLinks() {
  const { shortCode } = useParams();
  const navigate = useNavigate();
  const { links, loading, error, fetchLinks, createLink, deleteLink, fetchLinkStats } = useUTM();
  const { dashboards, fetchDashboards } = useDashboard();

  const [selectedDashboard, setSelectedDashboard] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [selectedLink, setSelectedLink] = useState(null);
  const [stats, setStats] = useState(null);
  const [formData, setFormData] = useState({
    dashboardId: '',
    baseUrl: '',
    utmSource: '',
    utmMedium: '',
    utmCampaign: '',
    utmContent: '',
    utmTerm: ''
  });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchDashboards();
  }, [fetchDashboards]);

  useEffect(() => {
    if (selectedDashboard) {
      fetchLinks(selectedDashboard);
    }
  }, [selectedDashboard, fetchLinks]);

  if (shortCode) {
    useEffect(() => {
      window.location.href = `/api/utm/${shortCode}/redirect`;
    }, [shortCode]);
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent"></div>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await createLink(formData);
      setShowCreateModal(false);
      setFormData({ dashboardId: '', baseUrl: '', utmSource: '', utmMedium: '', utmCampaign: '', utmContent: '', utmTerm: '' });
    } catch (err) {
      console.error('Erro ao criar link:', err);
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (url: string) => {
    await navigator.clipboard.writeText(url);
    alert('Link copiado!');
  };

  const handleViewStats = async (link) => {
    setSelectedLink(link);
    setShowStatsModal(true);
    try {
      const { data } = await fetch(`/api/utm/${link.id}/stats`);
      setStats(data);
    } catch (err) {
      console.error('Erro ao carregar stats:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Tem certeza que deseja excluir este link?')) return;
    try {
      await deleteLink(id);
    } catch (err) {
      console.error('Erro ao deletar:', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Links UTM</h1>
          <p className="text-surface-600 mt-1">Crie e gerencie links de trackeamento com parâmetros UTM</p>
        </div>
        <button onClick={() => setShowCreateModal(true)} className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Novo Link UTM
        </button>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="mb-6">
            <label className="label">Selecione o Dashboard</label>
            <select
              value={selectedDashboard}
              onChange={(e) => setSelectedDashboard(e.target.value)}
              className="input w-full max-w-xs"
            >
              <option value="">Escolha um dashboard...</option>
              {dashboards.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">{error}</div>
          )}

          {!selectedDashboard ? (
            <div className="text-center py-12 text-surface-500">
              <Link2 className="w-12 h-12 mx-auto mb-4 text-surface-300" />
              <p>Selecione um dashboard para ver os links UTM</p>
            </div>
          ) : loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="animate-pulse flex items-center gap-4 p-4 bg-surface-50 rounded-lg">
                  <div className="w-10 h-10 bg-surface-200 rounded"></div>
                  <div className="flex-1"><div className="h-4 w-3/4 bg-surface-200 rounded mb-2"></div><div className="h-3 w-1/2 bg-surface-200 rounded"></div></div>
                  <div className="w-32 h-8 bg-surface-200 rounded"></div>
                </div>
              ))}
            </div>
          ) : links.length === 0 ? (
            <div className="text-center py-12 text-surface-500">
              <Link2 className="w-12 h-12 mx-auto mb-4 text-surface-300" />
              <p className="mb-4">Nenhum link UTM criado ainda</p>
              <button onClick={() => setShowCreateModal(true)} className="btn-primary">
                <Plus className="w-4 h-4 mr-2" />
                Criar primeiro link
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {links.map((link) => (
                <div key={link.id} className="flex items-center gap-4 p-4 bg-surface-50 rounded-lg hover:bg-surface-100 transition-colors">
                  <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center flex-shrink-0">
                    <Link2 className="w-5 h-5 text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-surface-900 truncate">{link.utmCampaign}</span>
                      <span className="badge badge-gray">{link.utmSource}</span>
                      <span className="badge badge-gray">{link.utmMedium}</span>
                      {link.utmContent && <span className="badge badge-info">{link.utmContent}</span>}
                    </div>
                    <p className="text-sm text-surface-500 truncate mt-1">{link.fullUrl}</p>
                    <p className="text-xs text-surface-400 mt-1">Criado em {format(new Date(link.createdAt), 'dd/MM/yyyy HH:mm')}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-surface-900">{link.clicks}</span>
                    <span className="text-sm text-surface-500">cliques</span>
                    <button onClick={() => handleCopy(link.fullUrl)} className="btn-ghost p-2" title="Copiar link">
                      <Copy className="w-4 h-4" />
                    </button>
                    <a href={link.fullUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost p-2" title="Abrir">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                    <button onClick={() => handleViewStats(link)} className="btn-ghost p-2" title="Estatísticas">
                      <BarChart2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(link.id)} className="btn-ghost p-2 text-red-600 hover:bg-red-50" title="Excluir">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowCreateModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold">Novo Link UTM</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-surface-100 rounded-lg">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="label">Dashboard *</label>
                <select
                  value={formData.dashboardId}
                  onChange={(e) => setFormData({ ...formData, dashboardId: e.target.value })}
                  className="input"
                  required
                >
                  <option value="">Selecione...</option>
                  {dashboards.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">URL Base *</label>
                <input
                  type="url"
                  value={formData.baseUrl}
                  onChange={(e) => setFormData({ ...formData, baseUrl: e.target.value })}
                  className="input"
                  placeholder="https://meusite.com/produto"
                  required
                />
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="label">utm_source *</label>
                  <input
                    type="text"
                    value={formData.utmSource}
                    onChange={(e) => setFormData({ ...formData, utmSource: e.target.value })}
                    className="input"
                    placeholder="facebook, google, newsletter"
                    required
                  />
                </div>
                <div>
                  <label className="label">utm_medium *</label>
                  <input
                    type="text"
                    value={formData.utmMedium}
                    onChange={(e) => setFormData({ ...formData, utmMedium: e.target.value })}
                    className="input"
                    placeholder="cpc, email, social"
                    required
                  />
                </div>
                <div>
                  <label className="label">utm_campaign *</label>
                  <input
                    type="text"
                    value={formData.utmCampaign}
                    onChange={(e) => setFormData({ ...formData, utmCampaign: e.target.value })}
                    className="input"
                    placeholder="black_friday_2024"
                    required
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="label">utm_content</label>
                  <input
                    type="text"
                    value={formData.utmContent}
                    onChange={(e) => setFormData({ ...formData, utmContent: e.target.value })}
                    className="input"
                    placeholder="banner_topo, video_15s"
                  />
                </div>
                <div>
                  <label className="label">utm_term</label>
                  <input
                    type="text"
                    value={formData.utmTerm}
                    onChange={(e) => setFormData({ ...formData, utmTerm: e.target.value })}
                    className="input"
                    placeholder="promocao, tênis_corrida"
                  />
                </div>
              </div>
              <div className="p-3 bg-surface-50 rounded-lg">
                <p className="text-sm font-medium text-surface-700 mb-1">URL Final:</p>
                <code className="text-sm text-primary-600 break-all">
                  {formData.baseUrl}?utm_source={formData.utmSource}&utm_medium={formData.utmMedium}&utm_campaign={formData.utmCampaign}{formData.utmContent ? `&utm_content=${formData.utmContent}` : ''}{formData.utmTerm ? `&utm_term=${formData.utmTerm}` : ''}
                </code>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancelar</button>
                <button type="submit" className="btn-primary" disabled={creating}>
                  {creating ? 'Criando...' : 'Criar Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showStatsModal && selectedLink && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowStatsModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold">Estatísticas: {selectedLink.utmCampaign}</h3>
                <p className="text-sm text-surface-500">{selectedLink.fullUrl}</p>
              </div>
              <button onClick={() => setShowStatsModal(false)} className="p-2 hover:bg-surface-100 rounded-lg">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            {stats ? (
              <div className="space-y-6">
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-surface-900">{stats.totalClicks}</p>
                    <p className="text-sm text-surface-500">Total de Cliques</p>
                  </div>
                  <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-surface-900">{Object.values(stats.byDay).reduce((a, b) => a + b, 0)}</p>
                    <p className="text-sm text-surface-500">Dias com Dados</p>
                  </div>
                  <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-surface-900">{Object.keys(stats.byReferrer).length}</p>
                    <p className="text-sm text-surface-500">Fontes de Tráfego</p>
                  </div>
                  <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-surface-900">{selectedLink.clicks}</p>
                    <p className="text-sm text-surface-500">Cliques Totais (DB)</p>
                  </div>
                </div>

                {Object.keys(stats.byDay).length > 0 && (
                  <div className="card">
                    <div className="card-header"><h4 className="font-semibold">Cliques por Dia</h4></div>
                    <div className="card-body">
                      <table className="table">
                        <thead><tr><th>Data</th><th className="text-right">Cliques</th></tr></thead>
                        <tbody>
                          {Object.entries(stats.byDay).sort(([a], [b]) => b.localeCompare(a)).slice(0, 30).map(([day, count]) => (
                            <tr key={day}><td>{format(new Date(day), 'dd/MM/yyyy')}</td><td className="text-right font-medium">{count}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {Object.keys(stats.byReferrer).length > 0 && (
                  <div className="card">
                    <div className="card-header"><h4 className="font-semibold">Referenciadores</h4></div>
                    <div className="card-body">
                      <table className="table">
                        <thead><tr><th>Origem</th><th className="text-right">Cliques</th></tr></thead>
                        <tbody>
                          {Object.entries(stats.byReferrer).sort(([,a], [,b]) => b - a).map(([ref, count]) => (
                            <tr key={ref}><td>{ref}</td><td className="text-right font-medium">{count}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary-500 border-t-transparent mx-auto mb-4"></div>
                <p className="text-surface-600">Carregando estatísticas...</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}