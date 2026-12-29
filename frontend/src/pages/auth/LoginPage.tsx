import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import AuthShell from '../../components/AuthShell';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import { Divider, Field, FormError, PasswordInput, TextInput } from '../../components/FormField';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { homePathFor, type User } from '../../types/auth';

export default function LoginPage() {
  const { t, tx } = useLang();
  const { user, loading, login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <FullPageSpinner />;
  // Both redirects below use this, so whichever runs first after login goes to the same page.
  const nextPath = (u: User) => (from && u.status === 'ACTIVE' && u.role !== 'ADMIN' ? from : homePathFor(u));
  if (user && !busy) return <Navigate to={nextPath(user)} replace />;

  const go = (u: User) => navigate(nextPath(u), { replace: true });

  const fail = (err: unknown) => {
    const { code, message } = errorInfo(err);
    setError(tx(`err.${code}`, message));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) return setError(t('val.required'));
    setBusy(true);
    try {
      go(await login(email.trim(), password, remember));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle(credential: string) {
    setError(null);
    setBusy(true);
    try {
      go(await googleLogin(credential));
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <div className="bg-white rounded-2xl shadow-[0_10px_40px_rgba(13,44,110,0.08)] border border-slate-100 p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-extrabold text-navy-brand">{t('auth.welcome')}</h1>
          <p className="text-sm text-slate-500">{t('auth.loginSub')}</p>
        </div>

        <GoogleSignInButton onCredential={onGoogle} text="signin_with" />
        <p className="text-[11px] text-slate-400 text-center -mt-2">{t('auth.googleNewCustomer')}</p>

        <Divider label={t('auth.or')} />

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={error} />
          <Field label={t('auth.email')} htmlFor="email">
            <TextInput id="email" type="email" autoComplete="email" placeholder={t('auth.emailPh')} value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label={t('auth.password')} htmlFor="password">
            <PasswordInput id="password" autoComplete="current-password" placeholder={t('auth.passwordPh')} value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <div className="flex items-center justify-between text-sm">
            <label className="inline-flex items-center gap-2 text-slate-600 cursor-pointer">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-4 h-4 accent-blue-brand" />
              {t('auth.rememberMe')}
            </label>
            <Link to="/forgot-password" className="text-blue-brand hover:underline">{t('auth.forgot')}</Link>
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full h-11 justify-center disabled:opacity-60">
            {busy ? <><Loader2 size={17} className="animate-spin" /> {t('auth.loggingIn')}</> : t('auth.loginBtn')}
          </button>
        </form>

        <p className="text-center text-sm text-slate-500">
          {t('auth.noAccount')} <Link to="/signup" className="text-blue-brand font-semibold hover:underline">{t('auth.signupLink')}</Link>
        </p>
      </div>
    </AuthShell>
  );
}
