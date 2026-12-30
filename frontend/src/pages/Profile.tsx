import { useState } from 'react';
import { useAuth } from '../stores/authStore';
import { User, Mail, Lock, Save, Camera } from 'lucide-react';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeTab, setActiveTab] = useState('profile');

  const showToast = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), 4000);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/auth/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ name, email })
      });
      updateUser({ name, email });
      showToast('success', 'Perfil atualizado com sucesso');
    } catch (err) {
      showToast('error', 'Erro ao atualizar perfil');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast('error', 'As senhas não coincidem');
      return;
    }
    if (newPassword.length < 6) {
      showToast('error', 'A nova senha deve ter pelo menos 6 caracteres');
      return;
    }
    setSaving(true);
    try {
      await fetch('/api/auth/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });
      showToast('success', 'Senha alterada com sucesso');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      showToast('error', err.response?.data?.error || 'Erro ao alterar senha');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Perfil e Configurações</h1>
        <p className="text-surface-600 mt-1">Gerencie suas informações pessoais e segurança</p>
      </div>

      {message.type && (
        <div className={`p-4 rounded-lg flex items-center gap-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            {message.type === 'success' ? (
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            ) : (
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            )}
          </svg>
          <span>{message.text}</span>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-surface-900">Informações do Perfil</h3>
        </div>
        <div className="card-body">
          <div className="flex items-center gap-6 mb-6">
            <div className="relative">
              <div className="w-24 h-24 rounded-full bg-primary-100 flex items-center justify-center overflow-hidden">
                {user?.avatar ? (
                  <img src={user.avatar} alt={user.name || ''} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-primary-700 font-bold text-3xl">
                    {user?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <label className="absolute bottom-0 right-0 p-2 bg-primary-600 text-white rounded-full cursor-pointer hover:bg-primary-700 transition-colors">
                <Camera className="w-4 h-4" />
                <input type="file" accept="image/*" className="sr-only" />
              </label>
            </div>
            <div>
              <h4 className="text-xl font-semibold text-surface-900">{user?.name || 'Usuário'}</h4>
              <p className="text-surface-500">{user?.email}</p>
              <span className="badge badge-info mt-2 inline-block">{user?.plan || 'FREE'}</span>
            </div>
          </div>

          <div className="border-t border-surface-200 pt-6">
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="name" className="label">Nome</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input pl-10"
                      placeholder="Seu nome"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="email" className="label">Email</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input pl-10"
                      placeholder="seu@email.com"
                    />
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-surface-200 flex justify-end">
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? 'Salvando...' : <span className="flex items-center gap-2"><Save className="w-4 h-4" /> Salvar Alterações</span>}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-surface-900">Alterar Senha</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label htmlFor="currentPassword" className="label">Senha Atual</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                <input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="input pl-10"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="newPassword" className="label">Nova Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input pl-10"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
              <p className="mt-1 text-xs text-surface-500">Mínimo 6 caracteres</p>
            </div>
            <div>
              <label htmlFor="confirmPassword" className="label">Confirmar Nova Senha</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input pl-10"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>
            <div className="pt-4 border-t border-surface-200 flex justify-end">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Alterando...' : 'Alterar Senha'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card border-red-200">
        <div className="card-header">
          <h3 className="font-semibold text-surface-900 flex items-center gap-2">
            <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
            Zona de Perigo
          </h3>
        </div>
        <div className="card-body">
          <p className="text-sm text-surface-600 mb-4">
            Ao sair da sua conta, você será redirecionado para a página de login.
            Seus dados permanecerão salvos.
          </p>
          <button onClick={handleLogout} className="btn-outline text-red-600 border-red-300 hover:bg-red-50">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
            Sair da Conta
          </button>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="font-semibold text-surface-900">Informações da Conta</h3>
        </div>
        <div className="card-body">
          <dl className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <dt className="text-surface-500">ID do Usuário</dt>
              <dd className="font-mono text-surface-900 text-right">{user?.id}</dd>
              <dt className="text-surface-500">Plano</dt>
              <dd className="text-right"><span className="badge badge-info">{user?.plan}</span></dd>
              <dt className="text-surface-500">Criado em</dt>
              <dd className="text-right text-surface-900">{user?.createdAt ? new Date(user.createdAt).toLocaleString('pt-BR') : '—'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}