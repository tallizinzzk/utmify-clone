import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDashboard } from '../stores/dashboardStore';
import { useMeta } from '../stores/metaStore';
import { Save, Trash2, Link2, RefreshCw, Plus, X, Check, AlertCircle } from 'lucide-react';

export default function DashboardSettings() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentDashboard, loading: dashboardLoading, fetchDashboard, updateDashboard, deleteDashboard } = useDashboard();
  const { accounts, fetchAccounts, connectAccount, disconnectAccount } = useMeta();

  const [formData, setFormData] = useState({
    name: '',
    currency: 'BRL',
    timezone: 'America/Sao_Paulo',
    metaAccountId: ''
  });
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectForm, setConnectForm] = useState({
    metaAccountId: '',
    name: '',
    accessToken: '',
    currency: 'BRL',
    timezone: 'America/Sao_Paulo'
  });
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchDashboard(id);
    fetchAccounts();
  }, [id, fetchDashboard, fetchAccounts]);

  useEffect(() => {
    if (currentDashboard) {
      setFormData({
        name: currentDashboard.name,
        currency: currentDashboard.currency,
        timezone: currentDashboard.timezone,
        metaAccountId: currentDashboard.metaAccountId || ''
      });
    }
  }, [currentDashboard]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateDashboard(id, formData);
      showToast('success', 'Dashboard atualizado com sucesso');
    } catch (err) {
      showToast('error', 'Erro ao atualizar dashboard');
    } finally {
      setSaving(false);
    }
  };

  const handleConnectAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      await connectAccount(connectForm);
      showToast('success', 'Conta Meta Ads conectada com sucesso');
      setShowConnectModal(false);
      setConnectForm({ metaAccountId: '', name: '', accessToken: '', currency: 'BRL', timezone: 'America/Sao_Paulo' });
    } catch (err: any) {
      showToast('error', err.response?.data?.error || 'Erro ao conectar conta');
    } finally {
      setConnecting(false);
    }
  };

  const handleDisconnectAccount = async (accountId: string) => {
    if (!window.confirm('Tem certeza que deseja desconectar esta conta?')) return;
    try {
      await disconnectAccount(accountId);
      showToast('success', 'Conta desconectada');
    } catch (err) {
      showToast('error', 'Erro ao desconectar conta');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteDashboard(id);
      showToast('success', 'Dashboard excluído');
      navigate('/dashboards');
    } catch (err) {
      showToast('error', 'Erro ao excluir dashboard');
    } finally {
      setShowDeleteModal(false);
    }
  };

  if (dashboardLoading) {
    return (
      <div className="max-w-4xl mx-auto animate-pulse space-y-6">
        <div className="h-8 w-64 bg-surface-200 rounded"></div>
        <div className="card"><div className="card-body"><div className="h-64 bg-surface-100 rounded"></div></div></div>
      </div>
    );
  }

  if (!currentDashboard) {
    return (
      <div className="card text-center py-16 max-w-4xl mx-auto">
        <h3 className="text-lg font-medium text-surface-900 mb-2">Dashboard não encontrado</h3>
        <button onClick={() => navigate('/dashboards')} className="btn-primary mt-4">Voltar</button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Configurações do Dashboard</h1>
          <p className="text-surface-600">Gerencie configurações, integrações e dados</p>
        </div>
        <Link to={`/dashboards/${id}`} className="btn-outline">
          <X className="w-4 h-4 mr-2" />
          Voltar ao Dashboard
        </Link>
      </div>

      {message.type && (
        <div className={`p-4 rounded-lg flex items-center gap-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? <Check className="w-5 h-5 flex-shrink-0" /> : <AlertCircle className="w-5 h-5 flex-shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-surface-900 flex items-center gap-2">
                <Link2 className="w-5 h-5" />
                Informações Básicas
              </h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSave} className="space-y-6">
                <div>
                  <label htmlFor="name" className="label">Nome do Dashboard</label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input"
                    placeholder="Nome do dashboard"
                    required
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label htmlFor="currency" className="label">Moeda</label>
                    <select
                      id="currency"
                      name="currency"
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      className="input"
                    >
                      <option value="BRL">BRL - Real Brasileiro</option>
                      <option value="USD">USD - Dólar Americano</option>
                      <option value="EUR">EUR - Euro</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="timezone" className="label">Fuso Horário</label>
                    <select
                      id="timezone"
                      name="timezone"
                      value={formData.timezone}
                      onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                      className="input"
                    >
                      <option value="America/Sao_Paulo">America/Sao_Paulo (Brasília)</option>
                      <option value="America/New_York">America/New_York (Nova York)</option>
                      <option value="UTC">UTC</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-surface-200 flex justify-end">
                  <button type="submit" className="btn-primary" disabled={saving}>
                    {saving ? (
                      <span className="flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/></svg>
                        Salvando...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2"><Save className="w-4 h-4" /> Salvar Alterações</span>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="card">
            <div className="card-header flex items-center justify-between">
              <h3 className="font-semibold text-surface-900 flex items-center gap-2">
                <RefreshCw className="w-5 h-5" />
                Integração Meta Ads
              </h3>
              {currentDashboard.metaAccountId ? null : (
                <button onClick={() => setShowConnectModal(true)} className="btn-primary text-sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Conectar Conta
                </button>
              )}
            </div>
            <div className="card-body">
              {currentDashboard.metaAccount ? (
                <div className="space-y-4">
                  <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center">
                          <svg className="w-6 h-6 text-primary-600" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>
                          </svg>
                        </div>
                        <div>
                          <p className="font-medium text-surface-900">{currentDashboard.metaAccount.name}</p>
                          <p className="text-sm text-surface-500">ID: {currentDashboard.metaAccount.metaAccountId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="badge badge-success">Conectado</span>
                        {currentDashboard.metaAccount.lastSyncAt && (
                          <span className="text-xs text-surface-500">
                            Última sync: {new Date(currentDashboard.metaAccount.lastSyncAt).toLocaleString('pt-BR')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDisconnectAccount(currentDashboard.metaAccount.id)}
                    className="btn-outline text-red-600 border-red-300 hover:bg-red-50"
                  >
                    Desconectar Conta
                  </button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 bg-surface-100 rounded-full flex items-center justify-center">
                    <Link2 className="w-8 h-8 text-surface-400" />
                  </div>
                  <h4 className="font-medium text-surface-900 mb-2">Nenhuma conta Meta Ads conectada</h4>
                  <p className="text-surface-600 mb-4 max-w-md mx-auto">
                    Conecte uma conta Meta Ads para sincronizar campanhas, conjuntos de anúncios e anúncios automaticamente.
                  </p>
                  <button onClick={() => setShowConnectModal(true)} className="btn-primary">
                    <Plus className="w-4 h-4 mr-1" />
                    Conectar Conta Meta Ads
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-surface-900 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                Zona de Perigo
              </h3>
            </div>
            <div className="card-body">
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
                <p className="text-sm text-red-700">
                  <strong>Atenção:</strong> Esta ação é irreversível. Todos os dados do dashboard,
                  campanhas, insights e configurações serão permanentemente excluídos.
                </p>
              </div>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="btn-danger w-full"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Excluir Dashboard Permanentemente
              </button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="font-semibold text-surface-900">Informações</h3>
            </div>
            <div className="card-body">
              <dl className="space-y-4 text-sm">
                <div className="flex justify-between">
                  <dt className="text-surface-500">ID</dt>
                  <dd className="font-mono text-surface-900">{currentDashboard.id}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-surface-500">Criado em</dt>
                  <dd className="text-surface-900">{new Date(currentDashboard.createdAt).toLocaleString('pt-BR')}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-surface-500">Atualizado em</dt>
                  <dd className="text-surface-900">{new Date(currentDashboard.updatedAt).toLocaleString('pt-BR')}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-surface-500">Status</dt>
                  <dd className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-green-600">Ativo</span>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {showConnectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowConnectModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold">Conectar Conta Meta Ads</h3>
              <button onClick={() => setShowConnectModal(false)} className="p-2 hover:bg-surface-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConnectAccount} className="space-y-4">
              <div>
                <label className="label">Account ID</label>
                <input
                  type="text"
                  value={connectForm.metaAccountId}
                  onChange={(e) => setConnectForm({ ...connectForm, metaAccountId: e.target.value })}
                  className="input"
                  placeholder="act_123456789"
                  required
                />
                <p className="text-xs text-surface-500 mt-1">Encontrado no Gerenciador de Anúncios do Meta</p>
              </div>
              <div>
                <label className="label">Nome da Conta</label>
                <input
                  type="text"
                  value={connectForm.name}
                  onChange={(e) => setConnectForm({ ...connectForm, name: e.target.value })}
                  className="input"
                  placeholder="Minha Conta de Anúncios"
                  required
                />
              </div>
              <div>
                <label className="label">Access Token</label>
                <input
                  type="password"
                  value={connectForm.accessToken}
                  onChange={(e) => setConnectForm({ ...connectForm, accessToken: e.target.value })}
                  className="input"
                  placeholder="EAAG..."
                  required
                />
                <p className="text-xs text-surface-500 mt-1">Token com permissões ads_read, ads_management</p>
              </div>
              <div className="grid gap-4 grid-cols-2">
                <div>
                  <label className="label">Moeda</label>
                  <select
                    value={connectForm.currency}
                    onChange={(e) => setConnectForm({ ...connectForm, currency: e.target.value })}
                    className="input"
                  >
                    <option value="BRL">BRL</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
                <div>
                  <label className="label">Fuso Horário</label>
                  <select
                    value={connectForm.timezone}
                    onChange={(e) => setConnectForm({ ...connectForm, timezone: e.target.value })}
                    className="input"
                  >
                    <option value="America/Sao_Paulo">Brasília</option>
                    <option value="America/New_York">Nova York</option>
                    <option value="UTC">UTC</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-surface-200">
                <button type="button" onClick={() => setShowConnectModal(false)} className="btn-secondary">Cancelar</button>
                <button type="submit" className="btn-primary" disabled={connecting}>
                  {connecting ? 'Conectando...' : 'Conectar Conta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50" onClick={() => setShowDeleteModal(false)}>
          <div className="bg-white rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-red-600 mb-2">Confirmar Exclusão</h3>
            <p className="text-surface-600 mb-6">
              Tem certeza que deseja excluir o dashboard <strong>"{currentDashboard.name}"</strong>?
              Esta ação não pode ser desfeita.
            </p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setShowDeleteModal(false)} className="btn-secondary">Cancelar</button>
              <button onClick={handleDelete} className="btn-danger">
                <Trash2 className="w-4 h-4 mr-2" />
                Excluir Permanentemente
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}