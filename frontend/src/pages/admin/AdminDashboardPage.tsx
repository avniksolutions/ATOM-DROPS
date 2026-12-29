import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, Check, Clock, Globe, Loader2, LogOut, RotateCcw, Search, ShieldCheck, ShoppingBag, Store, Trash2, Wrench, X, type LucideIcon } from 'lucide-react';
import ActionBtn from './ActionBtn';
import AdminContent, { type ContentType } from './AdminContent';
import ConfirmDialog from '../../components/ConfirmDialog';
import Logo from '../../components/Logo';
import { api, errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import type { Role, User, UserStatus } from '../../types/auth';

interface Stats { pending: number; customers: number; sellers: number; repairers: number; suspended: number; total: number }
const sections = ['USERS', 'PRODUCTS', 'ORDERS', 'REPAIRS'] as const;
type Action = { user: User; status: UserStatus };

const statusBadge: Record<UserStatus, string> = {
  ACTIVE: 'badge-success',
  PENDING: 'badge-warning',
  REJECTED: 'badge-error',
  SUSPENDED: 'badge-error',
};
const roleKey = { CUSTOMER: 'auth.customer', SELLER: 'auth.seller', REPAIRER: 'auth.repairer', ADMIN: 'admin.portal' } as const;

export default function AdminDashboardPage() {
  const { t, lang, setLang } = useLang();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [section, setSection] = useState<'USERS' | ContentType>('USERS');
  const [removing, setRemoving] = useState<User | null>(null);
  const [tab, setTab] = useState<'pending' | 'all'>('pending');
  const [role, setRole] = useState<Role | ''>('');
  const [status, setStatus] = useState<UserStatus | ''>('');
  const [q, setQ] = useState('');
  const [confirm, setConfirm] = useState<Action | null>(null);
  const [reason, setReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const stats = useQuery({ queryKey: ['admin', 'stats'], queryFn: async () => (await api.get<Stats>('/admin/stats')).data });

  const filters = tab === 'pending' ? { status: 'PENDING' } : { role: role || undefined, status: status || undefined, q: q.trim() || undefined };
  const users = useQuery({
    queryKey: ['admin', 'users', filters],
    queryFn: async () => (await api.get<User[]>('/admin/users', { params: filters })).data,
  });

  const change = useMutation({
    mutationFn: async ({ user: u, status: s, note }: Action & { note?: string }) =>
      (await api.patch<User>(`/admin/users/${u.id}/status`, { status: s, note })).data,
    onSuccess: () => {
      setConfirm(null);
      setReason('');
      setActionError(null);
      qc.invalidateQueries({ queryKey: ['admin'] });
    },
    onError: (err) => setActionError(errorInfo(err).message),
  });

  const remove = useMutation({
    mutationFn: (u: User) => api.delete(`/admin/users/${u.id}`),
    onMutate: () => setActionError(null),
    onError: (err) => setActionError(errorInfo(err).message),
    onSettled: () => {
      setRemoving(null);
      return qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  // Reject and suspend need a reason; approve and reactivate run at once.
  const act = (u: User, s: UserStatus) => {
    setActionError(null);
    if (s === 'REJECTED' || s === 'SUSPENDED') setConfirm({ user: u, status: s });
    else change.mutate({ user: u, status: s });
  };

  const cards: { label: string; value?: number; icon: LucideIcon; tone: string }[] = [
    { label: t('admin.pending'), value: stats.data?.pending, icon: Clock, tone: 'bg-amber-50 text-amber-600' },
    { label: t('admin.customers'), value: stats.data?.customers, icon: ShoppingBag, tone: 'bg-cyan-50 text-cyan-700' },
    { label: t('admin.sellers'), value: stats.data?.sellers, icon: Store, tone: 'bg-blue-50 text-blue-brand' },
    { label: t('admin.repairers'), value: stats.data?.repairers, icon: Wrench, tone: 'bg-teal-50 text-teal-brand' },
    { label: t('admin.suspended'), value: stats.data?.suspended, icon: Ban, tone: 'bg-red-50 text-red-600' },
  ];

  const date = (iso: string) => new Date(iso).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB');
  const list = users.data ?? [];

  return (
    <div className="min-h-screen bg-bg-soft">
      <header className="bg-[#0A1F4E] text-white">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">
          <Logo light />
          <span className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold bg-white/10 rounded-full px-2.5 py-1"><ShieldCheck size={13} /> Admin</span>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => setLang(lang === 'en' ? 'bn' : 'en')} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/20 text-xs hover:bg-white/10">
              <Globe size={14} /> {lang === 'en' ? 'বাংলা' : 'English'}
            </button>
            <span className="hidden md:block text-sm text-white/80">{user?.fullName}</span>
            <button onClick={() => logout().then(() => navigate('/admin/login'))} className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-white">
              <LogOut size={16} /> {t('user.logout')}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8 space-y-6">
        <h1 className="text-2xl font-extrabold text-navy-brand">{t('admin.title')}</h1>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {cards.map(({ label, value, icon: Icon, tone }) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
              <span className={`w-11 h-11 rounded-xl grid place-items-center ${tone}`}><Icon size={20} /></span>
              <div>
                <p className="text-2xl font-extrabold text-navy-brand leading-none">{value ?? '–'}</p>
                <p className="text-xs text-slate-500 mt-1">{label}</p>
              </div>
            </div>
          ))}
        </div>

        <nav className="flex gap-2 overflow-x-auto pb-1">
          {sections.map((k) => (
            <button key={k} aria-pressed={section === k} onClick={() => setSection(k)} className={`whitespace-nowrap rounded-full px-4 py-2 text-sm border ${section === k ? 'bg-blue-brand border-blue-brand text-white font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-brand'}`}>
              {t(`ac.${k}`)}
            </button>
          ))}
        </nav>

        {section !== 'USERS' ? <AdminContent key={section} type={section} /> : <div className="bg-white rounded-2xl border border-slate-100">
          <div className="flex flex-wrap items-center gap-3 p-4 border-b border-slate-100">
            <div className="inline-flex rounded-[10px] bg-bg-soft p-1">
              {(['pending', 'all'] as const).map((k) => (
                <button key={k} onClick={() => setTab(k)} className={`px-4 py-1.5 rounded-lg text-sm font-medium transition ${tab === k ? 'bg-white text-blue-brand shadow-sm' : 'text-slate-500'}`}>
                  {t(k === 'pending' ? 'admin.tabPending' : 'admin.tabAll')}
                  {k === 'pending' && !!stats.data?.pending && <span className="ml-1.5 text-[11px] bg-amber-500 text-white rounded-full px-1.5">{stats.data.pending}</span>}
                </button>
              ))}
            </div>
            {tab === 'all' && (
              <div className="flex flex-wrap gap-2 ml-auto">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('admin.search')} className="h-9 w-64 rounded-lg border border-slate-200 pl-8 pr-3 text-sm outline-none focus:border-blue-brand" />
                </div>
                <select value={role} onChange={(e) => setRole(e.target.value as Role | '')} className="h-9 rounded-lg border border-slate-200 px-2 text-sm">
                  <option value="">{t('admin.allRoles')}</option>
                  <option value="CUSTOMER">{t('auth.customer')}</option>
                  <option value="SELLER">{t('auth.seller')}</option>
                  <option value="REPAIRER">{t('auth.repairer')}</option>
                </select>
                <select value={status} onChange={(e) => setStatus(e.target.value as UserStatus | '')} className="h-9 rounded-lg border border-slate-200 px-2 text-sm">
                  <option value="">{t('admin.allStatus')}</option>
                  {(['ACTIVE', 'PENDING', 'REJECTED', 'SUSPENDED'] as const).map((s) => <option key={s} value={s}>{t(`admin.st.${s}`)}</option>)}
                </select>
              </div>
            )}
          </div>

          {actionError && !confirm && <p className="mx-4 mt-4 text-sm text-red-600">{actionError}</p>}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-400 uppercase tracking-wide">
                <tr>
                  <th className="px-4 py-3 font-medium">{t('admin.colUser')}</th>
                  <th className="px-4 py-3 font-medium">{t('admin.colRole')}</th>
                  <th className="px-4 py-3 font-medium">{t('admin.colBusiness')}</th>
                  <th className="px-4 py-3 font-medium">{t('admin.colJoined')}</th>
                  <th className="px-4 py-3 font-medium">{t('admin.colStatus')}</th>
                  <th className="px-4 py-3 font-medium text-right">{t('admin.colActions')}</th>
                </tr>
              </thead>
              <tbody>
                {users.isLoading && (
                  <tr><td colSpan={6} className="py-12 text-center text-blue-brand"><Loader2 className="animate-spin inline" /></td></tr>
                )}
                {!users.isLoading && list.length === 0 && (
                  <tr><td colSpan={6} className="py-12 text-center text-slate-400">{t(tab === 'pending' ? 'admin.emptyPending' : 'admin.empty')}</td></tr>
                )}
                {list.map((u) => (
                  <tr key={u.id} className="border-t border-slate-50 hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">{u.fullName}</p>
                      <p className="text-xs text-slate-400">{u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{t(roleKey[u.role])}</td>
                    <td className="px-4 py-3">
                      <p className="text-slate-700">{u.businessName ?? '—'}</p>
                      <p className="text-xs text-slate-400">{[u.district, u.expertise].filter(Boolean).join(' · ')}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{date(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`badge ${statusBadge[u.status]}`}>{t(`admin.st.${u.status}`)}</span>
                      {u.reviewNote && <p className="text-[11px] text-slate-400 mt-1 max-w-[180px] truncate" title={u.reviewNote}>{u.reviewNote}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {u.status === 'PENDING' && (
                          <>
                            <ActionBtn icon={Check} label={t('admin.approve')} tone="green" onClick={() => act(u, 'ACTIVE')} disabled={change.isPending} />
                            <ActionBtn icon={X} label={t('admin.reject')} tone="red" onClick={() => act(u, 'REJECTED')} disabled={change.isPending} />
                          </>
                        )}
                        {u.status === 'ACTIVE' && <ActionBtn icon={Ban} label={t('admin.suspend')} tone="red" onClick={() => act(u, 'SUSPENDED')} disabled={change.isPending} />}
                        {(u.status === 'SUSPENDED' || u.status === 'REJECTED') && (
                          <ActionBtn icon={RotateCcw} label={t('admin.reactivate')} tone="blue" onClick={() => act(u, 'ACTIVE')} disabled={change.isPending} />
                        )}
                        <ActionBtn icon={Trash2} label={t('ac.remove')} tone="red" onClick={() => setRemoving(u)} disabled={change.isPending || remove.isPending} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>}
      </main>

      {removing && (
        <ConfirmDialog title={t('ac.removeUserTitle')} body={`${removing.businessName ?? removing.fullName} (${removing.email}). ${t(`ac.removeUser.${removing.role === 'SELLER' ? 'SELLER' : removing.role === 'REPAIRER' ? 'REPAIRER' : 'CUSTOMER'}`)}`}
          action={t('ac.remove')} keep={t('admin.cancel')} busy={remove.isPending} onConfirm={() => remove.mutate(removing)} onClose={() => setRemoving(null)} />
      )}

      {confirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center px-4" role="dialog" aria-modal="true">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-navy-brand">
              {t(confirm.status === 'REJECTED' ? 'admin.reasonTitleReject' : 'admin.reasonTitleSuspend')}
            </h2>
            <p className="text-sm text-slate-500">{confirm.user.fullName} · {confirm.user.email}</p>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">{t('admin.reasonLabel')}</span>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500} autoFocus className="w-full rounded-[10px] border border-slate-200 p-3 text-sm outline-none focus:border-blue-brand" />
            </label>
            {actionError && <p className="text-sm text-red-600">{actionError}</p>}
            <div className="flex justify-end gap-2">
              <button onClick={() => { setConfirm(null); setReason(''); setActionError(null); }} className="btn-secondary">{t('admin.cancel')}</button>
              <button
                onClick={() => change.mutate({ ...confirm, note: reason })}
                disabled={!reason.trim() || change.isPending}
                className="inline-flex items-center gap-1.5 rounded-[10px] bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
              >
                {change.isPending && <Loader2 size={15} className="animate-spin" />} {t('admin.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
