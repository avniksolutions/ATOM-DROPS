import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import Logo from '../../components/Logo';
import { FormError, PasswordInput, TextInput } from '../../components/FormField';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';

/** Separate admin-only entry point. No sign-up and no Google here. */
export default function AdminLoginPage() {
  const { t, tx } = useLang();
  const { user, loading, adminLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <FullPageSpinner />;
  if (user?.role === 'ADMIN' && !busy) return <Navigate to="/admin" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) return setError(t('val.required'));
    setBusy(true);
    try {
      await adminLogin(email.trim(), password);
      navigate('/admin', { replace: true });
    } catch (err) {
      const { code, message } = errorInfo(err);
      setError(tx(`err.${code}`, message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0A1F4E] relative overflow-hidden flex items-center justify-center px-4">
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-blue-brand/30 blur-3xl" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 rounded-full bg-violet-brand/30 blur-3xl" />
      <div className="relative w-full max-w-sm space-y-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <Logo light />
          <span className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 grid place-items-center text-cyan-brand"><ShieldCheck size={28} /></span>
          <div>
            <h1 className="text-2xl font-extrabold text-white">{t('admin.portal')}</h1>
            <p className="text-xs text-white/50 mt-1">{t('admin.restricted')}</p>
          </div>
        </div>
        <form onSubmit={onSubmit} noValidate className="bg-white rounded-2xl p-6 space-y-4 shadow-2xl">
          <FormError message={error} />
          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="text-sm font-medium text-slate-700">{t('auth.email')}</label>
            <TextInput id="admin-email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="text-sm font-medium text-slate-700">{t('auth.password')}</label>
            <PasswordInput id="admin-password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button type="submit" disabled={busy} className="w-full h-11 rounded-[10px] bg-navy-brand hover:bg-blue-brand text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition disabled:opacity-60">
            {busy ? <Loader2 size={17} className="animate-spin" /> : <ShieldCheck size={17} />} {t('admin.signIn')}
          </button>
        </form>
        <Link to="/" className="flex items-center justify-center gap-1.5 text-sm text-white/60 hover:text-white">
          <ArrowLeft size={15} /> {t('admin.backSite')}
        </Link>
      </div>
    </div>
  );
}
