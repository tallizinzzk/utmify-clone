import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDashboard } from '../stores/dashboardStore';
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, BarChart2, ExternalLink, RefreshCw, Settings } from 'lucide-react';

export default function DashboardList() {
  const { dashboards, loading, error, fetchDashboards, deleteDashboard } = useDashboard();

  useEffect(() => {
    fetchDashboards();
  }, [fetchDashboards]);

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Tem certeza que deseja excluir o dashboard "${name}"?`)) {
      try {
        await deleteDashboard(id);
      } catch (err) {
        console.error('Erro ao deletar:', err);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Dashboards</h1>
          <p className="text-surface-600 mt-1">Gerencie seus dashboards de trackeamento</p>
        </div>
        <Link to="/dashboards/new" className="btn-primary">
          <Plus className="w-4 h-4 mr-2" />
          Novo Dashboard
        </Link>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={fetchDashboards} className="text-sm font-medium hover:underline">Tentar novamente</button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card animate-pulse">
              <div className="card-header">
                <div className="h-4 w-3/4 bg-surface-200 rounded"></div>
              </div>
              <div className="card-body space-y-4">
                <div className="h-4 w-1/2 bg-surface-200 rounded"></div>
                <div className="h-4 w-1/3 bg-surface-200 rounded"></div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="h-16 bg-surface-200 rounded"></div>
                  <div className="h-16 bg-surface-200 rounded"></div>
                  <div className="h-16 bg-surface-200 rounded"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : dashboards.length === 0 ? (
        <div className="card text-center py-16">
          <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
            <BarChart2 className="w-8 h-8 text-primary-600" />
          </div>
          <h3 className="text-lg font-medium text-surface-900 mb-2">Nenhum dashboard ainda</h3>
          <p className="text-surface-600 mb-6 max-w-md mx-auto">
            Crie seu primeiro dashboard para começar a trackear suas métricas e campanhas.
          </p>
          <Link to="/dashboards/new" className="btn-primary inline-flex">
            <Plus className="w-4 h-4 mr-2" />
            Criar Dashboard
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {dashboards.map((dashboard) => (
            <div key={dashboard.id} className="card hover:shadow-md transition-shadow">
              <div className="card-header flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-surface-900 truncate">{dashboard.name}</h3>
                  <p className="text-sm text-surface-500 mt-1">
                    {dashboard.metaAccount ? dashboard.metaAccount.name : 'Sem integração Meta Ads'}
                  </p>
                </div>
                <div className="relative">
                  <button
                    className="p-2 rounded-lg hover:bg-surface-100 text-surface-500"
                    aria-label="Mais opções"
                  >
                    <MoreVertical className="w-5 h-5" />
                  </button>
                  <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-lg border border-surface-200 py-1 hidden group-hover:block z-10">
                    <Link
                      to={`/dashboards/${dashboard.id}`}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-surface-700 hover:bg-surface-50"
                    >
                      <BarChart2 className="w-4 h-4" />
                      Ver Dashboard
                    </Link>
                    <Link
                      to={`/dashboards/${dashboard.id}/settings`}
                      className="flex items-center gap-2 px-4 py-2 text-sm text-surface-700 hover:bg-surface-50"
                    >
                      <Settings className="w-4 h-4" />
                      Configurações
                    </Link>
                    <button
                      onClick={() => handleDelete(dashboard.id, dashboard.name)}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      Excluir
                    </button>
                  </div>
                </div>
              </div>
              <div className="card-body">
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center p-3 bg-surface-50 rounded-lg">
                    <p className="text-2xl font-bold text-surface-900">{dashboard._count.campaigns}</p>
                    <p className="text-xs text-surface-500">Campanhas</p>
                  </div>
                  <div className="text-center p-3 bg-surface-50 rounded-lg">
                    <p className="text-2xl font-bold text-surface-900">{dashboard._count.adSets}</p>
                    <p className="text-xs text-surface-500">Conjuntos</p>
                  </div>
                  <div className="text-center p-3 bg-surface-50 rounded-lg">
                    <p className="text-2xl font-bold text-surface-900">{dashboard._count.ads}</p>
                    <p className="text-xs text-surface-500">Anúncios</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/dashboards/${dashboard.id}`}
                    className="btn-outline flex-1 justify-center text-sm"
                  >
                    <BarChart2 className="w-4 h-4 mr-1" />
                    Acessar
                  </Link>
                  {dashboard.metaAccount && (
                    <Link
                      to={`/dashboards/${dashboard.id}/settings`}
                      className="btn-ghost text-sm"
                      title="Configurações"
                    >
                      <Settings className="w-4 h-4" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}