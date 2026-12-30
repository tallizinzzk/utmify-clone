import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useDashboard } from '../stores/dashboardStore';
import { useMeta } from '../stores/metaStore';
import { format, subDays, parseISO } from 'date-fns';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  FunnelChart, Funnel
} from 'recharts';
import {
  TrendingUp, TrendingDown, DollarSign, ShoppingCart, Users, Target,
  RefreshCw, Settings, Plus, Download, Filter, Calendar, ChevronLeft, ChevronRight,
  BarChart2, PieChart as PieChartIcon, Activity, ArrowUpRight, ArrowDownRight
} from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

function MetricCard({ title, value, change, icon: Icon, color = 'primary', loading = false }) {
  if (loading) {
    return (
      <div className="card p-6 animate-pulse">
        <div className="h-4 w-1/4 bg-surface-200 rounded mb-4"></div>
        <div className="h-8 w-1/2 bg-surface-200 rounded"></div>
        <div className="h-4 w-1/3 bg-surface-200 rounded mt-2"></div>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-surface-600">{title}</p>
          <p className="text-3xl font-bold text-surface-900 mt-1">{value}</p>
          {change !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              {change >= 0 ? (
                <TrendingUp className="w-4 h-4 text-green-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-600" />
              )}
              <span className={`text-sm font-medium ${change >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {change >= 0 ? '+' : ''}{change.toFixed(1)}%
              </span>
              <span className="text-sm text-surface-500">vs período anterior</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-xl bg-${color}-100`}>
          <Icon className={`w-6 h-6 text-${color}-600`} />
        </div>
      </div>
    </div>
  );
}

function DateRangePicker({ startDate, endDate, onChange, loading }) {
  const presets = [
    { label: 'Hoje', days: 0 },
    { label: 'Últimos 7 dias', days: 7 },
    { label: 'Últimos 30 dias', days: 30 },
    { label: 'Últimos 90 dias', days: 90 },
  ];

  return (
    <div className="flex items-center gap-3">
      <div className="relative">
        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
        <input
          type="date"
          value={startDate}
          onChange={(e) => onChange({ ...onChange, startDate: e.target.value })}
          className="input pl-10 w-40"
          disabled={loading}
        />
      </div>
      <span className="text-surface-400">–</span>
      <div className="relative">
        <input
          type="date"
          value={endDate}
          onChange={(e) => onChange({ ...onChange, endDate: e.target.value })}
          className="input w-40"
          disabled={loading}
        />
      </div>
      <div className="flex gap-1 ml-2">
        {presets.map((preset) => (
          <button
            key={preset.label}
            onClick={() => {
              const end = new Date();
              const start = subDays(end, preset.days);
              onChange({
                startDate: format(start, 'yyyy-MM-dd'),
                endDate: format(end, 'yyyy-MM-dd')
              });
            }}
            className="btn-ghost text-xs px-2 py-1"
            disabled={loading}
          >
            {preset.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function DashboardDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = id === 'new';
  const {
    currentDashboard,
    loading: dashboardLoading,
    fetchDashboard,
    createDashboard,
    updateDashboard,
    syncMetaData,
    fetchInsights,
    fetchFunnel,
    addFunnelStep,
    setCurrentDashboard
  } = useDashboard();
  const { searchObjects, fetchAccounts } = useMeta();

  const [dateRange, setDateRange] = useState({
    startDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd')
  });
  const [insights, setInsights] = useState(null);
  const [funnel, setFunnel] = useState([]);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [showNewFunnelStep, setShowNewFunnelStep] = useState(false);
  const [newFunnelStep, setNewFunnelStep] = useState({ name: '', eventName: '', order: 0, color: '#3b82f6' });

  useEffect(() => {
    if (!isNew) {
      fetchDashboard(id);
      fetchAccounts();
    } else {
      setCurrentDashboard(null);
    }
  }, [id, isNew, fetchDashboard, fetchAccounts, setCurrentDashboard]);

  useEffect(() => {
    if (currentDashboard && !isNew) {
      loadData();
    }
  }, [currentDashboard, dateRange, isNew]);

  const loadData = async () => {
    if (!currentDashboard) return;
    setInsightsLoading(true);
    try {
      const [insightsData, funnelData] = await Promise.all([
        fetchInsights(currentDashboard.id, dateRange),
        fetchFunnel(currentDashboard.id, dateRange)
      ]);
      setInsights(insightsData);
      setFunnel(funnelData);
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleSaveDashboard = async (data) => {
    try {
      if (isNew) {
        const dashboard = await createDashboard(data);
        navigate(`/dashboards/${dashboard.id}`);
      } else {
        await updateDashboard(id, data);
      }
    } catch (err) {
      console.error('Erro ao salvar:', err);
    }
  };

  const handleSync = async () => {
    if (!currentDashboard) return;
    try {
      await syncMetaData(currentDashboard.id);
      await loadData();
    } catch (err) {
      console.error('Erro ao sincronizar:', err);
    }
  };

  const handleAddFunnelStep = async () => {
    if (!currentDashboard) return;
    try {
      await addFunnelStep(currentDashboard.id, newFunnelStep);
      setShowNewFunnelStep(false);
      setNewFunnelStep({ name: '', eventName: '', order: 0, color: '#3b82f6' });
      await loadData();
    } catch (err) {
      console.error('Erro ao adicionar etapa:', err);
    }
  };

  if (isNew) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-surface-900">Novo Dashboard</h1>
            <p className="text-surface-600">Configure seu dashboard de trackeamento</p>
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <form onSubmit={(e) => { e.preventDefault(); handleSaveDashboard(Object.fromEntries(new FormData(e.currentTarget))); }} className="space-y-6">
              <div>
                <label htmlFor="name" className="label">Nome do Dashboard</label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  className="input"
                  placeholder="Ex: Black Friday 2024"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="label">Conta Meta Ads (opcional)</label>
                <select name="metaAccountId" className="input">
                  <option value="">Selecione uma conta...</option>
                </select>
                <p className="mt-1 text-sm text-surface-500">Conecte uma conta Meta Ads para sincronizar campanhas automaticamente</p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="currency" className="label">Moeda</label>
                  <select id="currency" name="currency" className="input" defaultValue="BRL">
                    <option value="BRL">BRL - Real Brasileiro</option>
                    <option value="USD">USD - Dólar Americano</option>
                    <option value="EUR">EUR - Euro</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="timezone" className="label">Fuso Horário</label>
                  <select id="timezone" name="timezone" className="input" defaultValue="America/Sao_Paulo">
                    <option value="America/Sao_Paulo">America/Sao_Paulo (Brasília)</option>
                    <option value="America/New_York">America/New_York (Nova York)</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
                <Link to="/dashboards" className="btn-secondary">Cancelar</Link>
                <button type="submit" className="btn-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Dashboard
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  if (dashboardLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-surface-200 rounded"></div>
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card p-6">
              <div className="h-4 w-1/4 bg-surface-200 rounded mb-4"></div>
              <div className="h-8 w-1/2 bg-surface-200 rounded"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!currentDashboard) {
    return (
      <div className="card text-center py-16">
        <h3 className="text-lg font-medium text-surface-900 mb-2">Dashboard não encontrado</h3>
        <Link to="/dashboards" className="btn-primary inline-flex mt-4">
          Voltar aos Dashboards
        </Link>
      </div>
    );
  }

  const totalSpend = Object.values(insights || {}).reduce((sum, v) => sum + (v.spend || 0), 0);
  const totalRevenue = Object.values(insights || {}).reduce((sum, v) => sum + (v.conversionValue || 0), 0);
  const totalConversions = Object.values(insights || {}).reduce((sum, v) => sum + (v.conversions || 0), 0);
  const avgRoas = totalSpend > 0 ? totalRevenue / totalSpend : 0;
  const avgCpa = totalConversions > 0 ? totalSpend / totalConversions : 0;

  const dailyData = Object.entries(insights || {})
    .reduce((acc, [key, value]) => {
      const date = key.split('_').pop() || '';
      if (!acc[date]) acc[date] = { date, spend: 0, revenue: 0, conversions: 0, roas: 0 };
      acc[date].spend += value.spend || 0;
      acc[date].revenue += value.conversionValue || 0;
      acc[date].conversions += value.conversions || 0;
      return acc;
    }, {});
  
  const chartData = Object.values(dailyData)
    .map(d => ({ ...d, roas: d.spend > 0 ? d.revenue / d.spend : 0 }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);

  const spendByCampaign = Object.entries(insights || {})
    .reduce((acc, [key, value]) => {
      const campaignId = key.split('_')[1] || 'unknown';
      if (!acc[campaignId]) acc[campaignId] = { name: `Campanha ${campaignId.slice(-4)}`, spend: 0, revenue: 0 };
      acc[campaignId].spend += value.spend || 0;
      acc[campaignId].revenue += value.conversionValue || 0;
      return acc;
    }, {});
  
  const campaignData = Object.values(spendByCampaign)
    .sort((a, b) => b.spend - a.spend)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">{currentDashboard.name}</h1>
          <p className="text-surface-600">
            {currentDashboard.metaAccount ? currentDashboard.metaAccount.name : 'Sem integração Meta Ads'}
            {' • '}{currentDashboard.currency}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <DateRangePicker
            startDate={dateRange.startDate}
            endDate={dateRange.endDate}
            onChange={setDateRange}
            loading={insightsLoading}
          />
          <button
            onClick={handleSync}
            disabled={insightsLoading}
            className="btn-outline"
            title="Sincronizar com Meta Ads"
          >
            <RefreshCw className={`w-4 h-4 ${insightsLoading ? 'animate-spin' : ''}`} />
          </button>
          <Link to={`/dashboards/${id}/settings`} className="btn-ghost" title="Configurações">
            <Settings className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Investimento Total"
          value={`R$ ${totalSpend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          icon={DollarSign}
          color="blue"
          loading={insightsLoading}
        />
        <MetricCard
          title="Receita"
          value={`R$ ${totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          icon={ShoppingCart}
          color="green"
          loading={insightsLoading}
        />
        <MetricCard
          title="ROAS Médio"
          value={avgRoas.toFixed(2)}
          icon={Target}
          color="purple"
          loading={insightsLoading}
        />
        <MetricCard
          title="CPA Médio"
          value={`R$ ${avgCpa.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
          icon={Users}
          color="orange"
          loading={insightsLoading}
        />
      </div>

      <div className="flex gap-2 border-b border-surface-200">
        {[
          { id: 'overview', label: 'Visão Geral', icon: BarChart2 },
          { id: 'campaigns', label: 'Campanhas', icon: Target },
          { id: 'funnel', label: 'Funil', icon: PieChartIcon },
          { id: 'creatives', label: 'Criativos', icon: Activity },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-surface-500 hover:text-surface-700 hover:border-surface-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-surface-900">Gasto vs Receita (últimos 30 dias)</h3>
            </div>
            <div className="card-body h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tickFormatter={(v) => format(parseISO(v), 'dd/MM')} stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `R$ ${(v/1000).toFixed(0)}k`} />
                  <Tooltip
                    formatter={(value, name) => [
                      name === 'spend' ? `R$ ${value.toLocaleString('pt-BR')}` : `R$ ${value.toLocaleString('pt-BR')}`,
                      name === 'spend' ? 'Gasto' : 'Receita'
                    ]}
                    labelFormatter={(v) => format(parseISO(v), 'dd/MM/yyyy')}
                  />
                  <Legend />
                  <Area type="monotone" dataKey="spend" stroke="#3b82f6" fillOpacity={1} fill="url(#colorSpend)" name="Gasto" />
                  <Area type="monotone" dataKey="revenue" stroke="#10b981" fillOpacity={1} fill="url(#colorRevenue)" name="Receita" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-surface-900">ROAS Diário</h3>
            </div>
            <div className="card-body h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tickFormatter={(v) => format(parseISO(v), 'dd/MM')} stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `${v.toFixed(1)}x`} />
                  <Tooltip
                    formatter={(value) => [`${value.toFixed(2)}x`, 'ROAS']}
                    labelFormatter={(v) => format(parseISO(v), 'dd/MM/yyyy')}
                  />
                  <Line
                    type="monotone"
                    dataKey="roas"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-surface-900">Gasto por Campanha</h3>
            </div>
            <div className="card-body h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campaignData} layout="vertical" margin={{ top: 10, right: 30, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" stroke="#94a3b8" fontSize={12} tickFormatter={(v) => `R$ ${(v/1000).toFixed(0)}k`} />
                  <YAxis type="category" dataKey="name" width={120} stroke="#94a3b8" fontSize={12} />
                  <Tooltip formatter={(value) => [`R$ ${value.toLocaleString('pt-BR')}`, 'Gasto']} />
                  <Bar dataKey="spend" fill="#3b82f6" radius={[0, 4, 4, 0]} name="Gasto" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-surface-900">Distribuição de Conversões</h3>
            </div>
            <div className="card-body h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={campaignData.map((c, i) => ({
                      name: c.name,
                      value: c.revenue,
                      fill: COLORS[i % COLORS.length]
                    }))}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {campaignData.map((_, i) => (
                      <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`R$ ${value.toLocaleString('pt-BR')}`, 'Receita']} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'funnel' && (
        <div className="card">
          <div className="card-header flex items-center justify-between">
            <h3 className="font-semibold text-surface-900">Funil de Conversão</h3>
            <button
              onClick={() => setShowNewFunnelStep(true)}
              className="btn-primary text-sm"
            >
              <Plus className="w-4 h-4 mr-1" />
              Adicionar Etapa
            </button>
          </div>
          <div className="card-body">
            {funnel.length === 0 ? (
              <div className="text-center py-12 text-surface-500">
                <PieChartIcon className="w-12 h-12 mx-auto mb-4 text-surface-300" />
                <p className="mb-4">Nenhuma etapa de funil configurada</p>
                <button
                  onClick={() => setShowNewFunnelStep(true)}
                  className="btn-primary"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Criar primeira etapa
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Ordem</th>
                      <th>Etapa</th>
                      <th>Evento</th>
                      <th className="text-center">Contagem</th>
                      <th className="text-center">Taxa de Conversão</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {funnel.map((step, index) => (
                      <tr key={step.id}>
                        <td className="font-medium">{step.order}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: step.color }}
                            />
                            <span>{step.name}</span>
                          </div>
                        </td>
                        <td className="text-surface-500 text-sm">{step.eventName}</td>
                        <td className="text-center font-semibold text-lg">{step.count.toLocaleString('pt-BR')}</td>
                        <td className="text-center">
                          {index === 0 ? (
                            <span className="badge badge-gray">100%</span>
                          ) : (
                            <span className="font-medium">
                              {step.conversionRate.toFixed(1)}%
                            </span>
                          )}
                        </td>
                        <td className="text-right">
                          <button className="btn-ghost text-sm p-1" title="Editar">
                            ✏️
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {funnel.length > 1 && (
              <div className="mt-8">
                <h4 className="font-medium text-surface-900 mb-4">Visualização do Funil</h4>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <FunnelChart
                      data={funnel.map((s, i) => ({ name: s.name, value: s.count, fill: s.color }))}
                      dataKey="value"
                      nameKey="name"
                      stroke="#fff"
                      strokeWidth={1}
                    >
                      {funnel.map((_, i) => (
                        <Cell key={`funnel-${i}`} fill={funnel[i].color} />
                      ))}
                      <Tooltip formatter={(value) => [value.toLocaleString('pt-BR'), 'Eventos']} />
                    </FunnelChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'campaigns' && (
        <div className="card">
          <div className="card-body p-0">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Campanha</th>
                    <th>Objetivo</th>
                    <th>Status</th>
                    <th className="text-right">Gasto</th>
                    <th className="text-right">Receita</th>
                    <th className="text-right">ROAS</th>
                    <th className="text-right">Conversões</th>
                    <th className="text-right">CPA</th>
                  </tr>
                </thead>
                <tbody>
                  {campaignData.map((camp) => (
                    <tr key={camp.name}>
                      <td className="font-medium">{camp.name}</td>
                      <td>CONVERSIONS</td>
                      <td>
                        <span className="badge badge-success">Ativa</span>
                      </td>
                      <td className="text-right">R$ {camp.spend.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                      <td className="text-right">R$ {camp.revenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
                      <td className="text-right font-medium text-green-600">
                        {camp.spend > 0 ? (camp.revenue / camp.spend).toFixed(2) : 0}x
                      </td>
                      <td className="text-right">—</td>
                      <td className="text-right">—</td>
                    </tr>
                  ))}
                  {campaignData.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-surface-500">
                        Nenhuma campanha sincronizada ainda. Clique em "Sincronizar" para buscar dados do Meta Ads.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'creatives' && (
        <div className="card">
          <div className="card-body p-0">
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Anúncio</th>
                    <th>Tipo</th>
                    <th>Status</th>
                    <th className="text-right">Impressões</th>
                    <th className="text-right">Cliques</th>
                    <th className="text-right">CTR</th>
                    <th className="text-right">CPC</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="font-medium">Anúncio - Carrossel Produtos</td>
                    <td><span className="badge badge-info">Carrossel</span></td>
                    <td><span className="badge badge-success">Ativo</span></td>
                    <td className="text-right">45.231</td>
                    <td className="text-right">1.204</td>
                    <td className="text-right">2.66%</td>
                    <td className="text-right">R$ 1,04</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Anúncio - Vídeo Demo</td>
                    <td><span className="badge badge-purple">Vídeo</span></td>
                    <td><span className="badge badge-success">Ativo</span></td>
                    <td className="text-right">32.109</td>
                    <td className="text-right">890</td>
                    <td className="text-right">2.77%</td>
                    <td className="text-right">R$ 1,00</td>
                  </tr>
                  <tr>
                    <td className="font-medium">Anúncio - Imagem Estática</td>
                    <td><span className="badge badge-gray">Imagem</span></td>
                    <td><span className="badge badge-gray">Pausado</span></td>
                    <td className="text-right">12.456</td>
                    <td className="text-right">312</td>
                    <td className="text-right">2.50%</td>
                    <td className="text-right">R$ 0,89</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {showNewFunnelStep && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowNewFunnelStep(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold mb-4">Nova Etapa do Funil</h3>
            <form onSubmit={(e) => { e.preventDefault(); handleAddFunnelStep(); }} className="space-y-4">
              <div>
                <label className="label">Nome da Etapa</label>
                <input
                  type="text"
                  value={newFunnelStep.name}
                  onChange={(e) => setNewFunnelStep({ ...newFunnelStep, name: e.target.value })}
                  className="input"
                  placeholder="Ex: Compra Finalizada"
                  required
                />
              </div>
              <div>
                <label className="label">Nome do Evento (tracking)</label>
                <input
                  type="text"
                  value={newFunnelStep.eventName}
                  onChange={(e) => setNewFunnelStep({ ...newFunnelStep, eventName: e.target.value })}
                  className="input"
                  placeholder="Ex: purchase"
                  required
                />
              </div>
              <div className="grid gap-4 grid-cols-2">
                <div>
                  <label className="label">Ordem</label>
                  <input
                    type="number"
                    value={newFunnelStep.order}
                    onChange={(e) => setNewFunnelStep({ ...newFunnelStep, order: parseInt(e.target.value) })}
                    className="input"
                    min={0}
                  />
                </div>
                <div>
                  <label className="label">Cor</label>
                  <input
                    type="color"
                    value={newFunnelStep.color}
                    onChange={(e) => setNewFunnelStep({ ...newFunnelStep, color: e.target.value })}
                    className="input h-10 p-1"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
                <button type="button" onClick={() => setShowNewFunnelStep(false)} className="btn-secondary">Cancelar</button>
                <button type="submit" className="btn-primary">Adicionar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}