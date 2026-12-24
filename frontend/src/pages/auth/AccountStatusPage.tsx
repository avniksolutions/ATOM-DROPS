import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Clock, Loader2, LogOut, RefreshCw, XCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { homePathFor } from '../../types/auth';

/** What a seller or repairer sees while the admin team reviews (or after it rejects) their account. */
export default function AccountStatusPage() {
  const { t, lang } = useLang();
  const { user, reload, logout } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  if (!user) return <Navigate to="/login" replace />;
  if (user.status === 'ACTIVE' || user.role === 'ADMIN') return <Navigate to={homePathFor(user)} replace />;

  const rejected = user.status === 'REJECTED';
  const roleKey = user.role === 'SELLER' ? 'auth.seller' : user.role === 'REPAIRER' ? 'auth.repairer' : 'auth.customer';

  async function check() {
    setChecking(true);
    setNote(null);
    const u = await reload();
    setChecking(false);
    if (!u) return navigate('/login', { replace: true });
    if (u.status === 'ACTIVE') return navigate(homePathFor(u), { replace: true });
    if (u.status === 'PENDING') setNote(t('status.stillPending'));
  }

  return (
    <section className="max-w-xl mx-auto px-4 py-16">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-[0_10px_40px_rgba(13,44,110,0.08)] p-8 text-center space-y-5">
        <span className={`mx-auto w-16 h-16 rounded-2xl grid place-items-center ${rejected ? 'bg-red-50 text-red-500' : 'bg-amber-50 text-amber-500'}`}>
          {rejected ? <XCircle size={32} /> : <Clock size={32} />}
        </span>
        <div className="space-y-2">
          <h1 className="text-2xl font-extrabold text-navy-brand">{t(rejected ? 'status.rejectedTitle' : 'status.pendingTitle')}</h1>
          <p className="text-sm text-slate-500 leading-relaxed">{t(rejected ? 'status.rejectedDesc' : 'status.pendingDesc')}</p>
        </div>

        {rejected && user.reviewNote && (
          <div className="text-left rounded-[10px] border border-red-200 bg-red-50 px-4 py-3 text-sm">
            <p className="font-semibold text-red-700">{t('status.reason')}</p>
            <p className="text-red-700/90 mt-0.5">{user.reviewNote}</p>
          </div>
        )}

        <dl className="text-left grid grid-cols-2 gap-3 rounded-xl bg-bg-soft p-4 text-sm">
          <div><dt className="text-slate-400 text-xs">{t('status.accountType')}</dt><dd className="font-semibold text-navy-brand">{t(roleKey)}</dd></div>
          <div><dt className="text-slate-400 text-xs">{t('status.business')}</dt><dd className="font-semibold text-navy-brand">{user.businessName ?? '—'}</dd></div>
          <div><dt className="text-slate-400 text-xs">{t('auth.email')}</dt><dd className="font-medium text-slate-700 break-all">{user.email}</dd></div>
          <div><dt className="text-slate-400 text-xs">{t('status.submitted')}</dt><dd className="font-medium text-slate-700">{new Date(user.createdAt).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB')}</dd></div>
        </dl>

        {note && <p className="text-sm text-amber-700">{note}</p>}

        <div className="flex flex-wrap justify-center gap-3">
          {!rejected && (
            <button onClick={check} disabled={checking} className="btn-primary disabled:opacity-60">
              {checking ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} {t(checking ? 'status.checking' : 'status.check')}
            </button>
          )}
          {rejected && <a href="mailto:support@atomdrops.com" className="btn-primary">{t('status.contact')}</a>}
          <Link to="/marketplace" className="btn-secondary">{t('status.browse')}</Link>
          <button onClick={() => logout().then(() => navigate('/'))} className="inline-flex items-center gap-1.5 px-4 py-2 text-sm text-slate-500 hover:text-red-600">
            <LogOut size={16} /> {t('user.logout')}
          </button>
        </div>
      </div>
    </section>
  );
}
