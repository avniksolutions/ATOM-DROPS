import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Info, Loader2, ShoppingBag, Store, Wrench, Zap, type LucideIcon } from 'lucide-react';
import AuthShell from '../../components/AuthShell';
import GoogleSignInButton from '../../components/GoogleSignInButton';
import { Divider, Field, FormError, PasswordInput, SelectInput, TextInput } from '../../components/FormField';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { districts, PHONE_REGEX, repairExpertise } from '../../data/bangladesh';
import { homePathFor, type RegisterData } from '../../types/auth';
import type { TranslationKey } from '../../i18n/translations';

type SignupRole = RegisterData['role'];

const roleCards: { role: SignupRole; icon: LucideIcon; title: TranslationKey; desc: TranslationKey; gradient: string }[] = [
  { role: 'CUSTOMER', icon: ShoppingBag, title: 'auth.customer', desc: 'auth.customerDesc', gradient: 'from-cyan-brand to-blue-brand' },
  { role: 'SELLER', icon: Store, title: 'auth.seller', desc: 'auth.sellerDesc', gradient: 'from-blue-brand to-navy-brand' },
  { role: 'REPAIRER', icon: Wrench, title: 'auth.repairer', desc: 'auth.repairerDesc', gradient: 'from-teal-brand to-cyan-brand' },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

const empty = { fullName: '', email: '', phone: '', businessName: '', district: '', expertise: '', password: '', confirm: '' };
type Form = typeof empty;

export default function SignupPage() {
  const { t, tx } = useLang();
  const { user, loading, register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const preset = params.get('role')?.toUpperCase() as SignupRole | undefined;

  const [role, setRole] = useState<SignupRole | null>(preset && roleCards.some((c) => c.role === preset) ? preset : null);
  const [step, setStep] = useState<1 | 2>(1);
  const [form, setForm] = useState<Form>(empty);
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Form | 'agree', string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <FullPageSpinner />;
  if (user && !busy) return <Navigate to={homePathFor(user)} replace />;

  const isBusiness = role === 'SELLER' || role === 'REPAIRER';
  const set = (k: keyof Form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  // The fields a business account needs even when it signs up with Google.
  const businessReady = !isBusiness || (PHONE_REGEX.test(form.phone) && form.businessName.trim() !== '' && form.district !== '');

  function validate() {
    const e: typeof errors = {};
    if (!form.fullName.trim()) e.fullName = t('val.required');
    if (!EMAIL_REGEX.test(form.email.trim())) e.email = t('val.email');
    if (form.phone ? !PHONE_REGEX.test(form.phone) : isBusiness) e.phone = form.phone ? t('val.phone') : t('val.required');
    if (isBusiness && !form.businessName.trim()) e.businessName = t('val.required');
    if (isBusiness && !form.district) e.district = t('val.required');
    if (!PASSWORD_REGEX.test(form.password)) e.password = t('val.password');
    if (form.confirm !== form.password) e.confirm = t('val.match');
    if (!agree) e.agree = t('val.agree');
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const businessFields = () => ({
    phone: form.phone || undefined,
    businessName: isBusiness ? form.businessName.trim() : undefined,
    district: form.district || undefined,
    expertise: role === 'REPAIRER' ? form.expertise || undefined : undefined,
  });

  const fail = (err: unknown) => {
    const { code, message } = errorInfo(err);
    setError(tx(`err.${code}`, message));
  };

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    if (!role || !validate()) return;
    setBusy(true);
    try {
      const u = await register({ role, fullName: form.fullName.trim(), email: form.email.trim(), password: form.password, ...businessFields() });
      navigate(homePathFor(u), { replace: true });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  async function onGoogle(credential: string) {
    if (!role) return;
    setError(null);
    setBusy(true);
    try {
      const u = await googleLogin(credential, { role, ...businessFields() });
      navigate(homePathFor(u), { replace: true });
    } catch (err) {
      fail(err);
    } finally {
      setBusy(false);
    }
  }

  if (step === 1) {
    return (
      <AuthShell wide>
        <div className="text-center space-y-2 mb-7">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-brand">{t('auth.chooseTitle')}</h1>
          <p className="text-sm text-slate-500">{t('auth.chooseSub')}</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {roleCards.map(({ role: r, icon: Icon, title, desc, gradient }) => {
            const selected = role === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                aria-pressed={selected}
                className={`relative text-left bg-white rounded-2xl border-2 p-5 transition card-hover ${selected ? 'border-blue-brand shadow-[0_10px_30px_rgba(26,94,184,0.18)]' : 'border-slate-100'}`}
              >
                {selected && <span className="absolute top-3 right-3 w-6 h-6 rounded-full bg-blue-brand text-white grid place-items-center"><Check size={14} /></span>}
                <span className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} text-white grid place-items-center mb-4`}><Icon size={22} /></span>
                <h3 className="font-bold text-navy-brand">{t(title)}</h3>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed min-h-[3.5rem]">{t(desc)}</p>
                {r === 'CUSTOMER' ? (
                  <span className="badge badge-success mt-3"><Zap size={12} /> {t('auth.instant')}</span>
                ) : (
                  <span className="badge badge-warning mt-3"><Clock size={12} /> {t('auth.needsReview')}</span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-7 flex flex-col items-center gap-4">
          <button type="button" disabled={!role} onClick={() => setStep(2)} className="btn-primary px-10 h-11 disabled:opacity-50">
            {t('auth.continue')}
          </button>
          <p className="text-sm text-slate-500">
            {t('auth.haveAccount')} <Link to="/login" className="text-blue-brand font-semibold hover:underline">{t('auth.loginLink')}</Link>
          </p>
        </div>
      </AuthShell>
    );
  }

  const card = roleCards.find((c) => c.role === role)!;
  const CardIcon = card.icon;

  return (
    <AuthShell>
      <div className="bg-white rounded-2xl shadow-[0_10px_40px_rgba(13,44,110,0.08)] border border-slate-100 p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-blue-brand">
            <ArrowLeft size={15} /> {t('auth.changeType')}
          </button>
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold text-white rounded-full px-3 py-1 bg-gradient-to-r ${card.gradient}`}>
            <CardIcon size={13} /> {t(card.title)}
          </span>
        </div>
        <h1 className="text-2xl font-extrabold text-navy-brand">{t('auth.createTitle')}</h1>

        {isBusiness && (
          <div className="flex gap-2.5 rounded-[10px] bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs text-amber-800">
            <Info size={16} className="shrink-0 mt-0.5" /> {t('auth.reviewNotice')}
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <FormError message={error} />
          <Field label={t('auth.fullName')} htmlFor="fullName" error={errors.fullName}>
            <TextInput id="fullName" autoComplete="name" placeholder={t('auth.fullNamePh')} value={form.fullName} onChange={set('fullName')} invalid={!!errors.fullName} />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={t('auth.email')} htmlFor="email" error={errors.email}>
              <TextInput id="email" type="email" autoComplete="email" placeholder={t('auth.emailPh')} value={form.email} onChange={set('email')} invalid={!!errors.email} />
            </Field>
            <Field label={isBusiness ? t('auth.phone') : t('auth.phoneOptional')} htmlFor="phone" error={errors.phone}>
              <TextInput id="phone" type="tel" inputMode="numeric" autoComplete="tel" maxLength={11} placeholder={t('auth.phonePh')} value={form.phone} onChange={set('phone')} invalid={!!errors.phone} />
            </Field>
          </div>

          {isBusiness && (
            <>
              <Field label={role === 'SELLER' ? t('auth.shopName') : t('auth.repairShopName')} htmlFor="businessName" error={errors.businessName}>
                <TextInput id="businessName" placeholder={role === 'SELLER' ? t('auth.shopNamePh') : t('auth.repairShopNamePh')} value={form.businessName} onChange={set('businessName')} invalid={!!errors.businessName} />
              </Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label={t('auth.district')} htmlFor="district" error={errors.district}>
                  <SelectInput id="district" value={form.district} onChange={set('district')} invalid={!!errors.district}>
                    <option value="">{t('auth.selectDistrict')}</option>
                    {districts.map((d) => <option key={d} value={d}>{d}</option>)}
                  </SelectInput>
                </Field>
                {role === 'REPAIRER' && (
                  <Field label={t('auth.expertise')} htmlFor="expertise">
                    <SelectInput id="expertise" value={form.expertise} onChange={set('expertise')}>
                      <option value="">{t('auth.selectExpertise')}</option>
                      {repairExpertise.map((x) => <option key={x} value={x}>{x}</option>)}
                    </SelectInput>
                  </Field>
                )}
              </div>
            </>
          )}

          <Field label={t('auth.passwordNew')} htmlFor="password" error={errors.password} hint={t('auth.passwordHint')}>
            <PasswordInput id="password" autoComplete="new-password" value={form.password} onChange={set('password')} invalid={!!errors.password} />
          </Field>
          <Field label={t('auth.confirmPassword')} htmlFor="confirm" error={errors.confirm}>
            <PasswordInput id="confirm" autoComplete="new-password" placeholder={t('auth.confirmPh')} value={form.confirm} onChange={set('confirm')} invalid={!!errors.confirm} />
          </Field>

          <div>
            <label className="inline-flex items-start gap-2 text-sm text-slate-600 cursor-pointer">
              <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="w-4 h-4 mt-0.5 accent-blue-brand" />
              {t('auth.agree')}
            </label>
            {errors.agree && <p className="text-xs text-red-600 mt-1">{errors.agree}</p>}
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full h-11 justify-center disabled:opacity-60">
            {busy ? <><Loader2 size={17} className="animate-spin" /> {t('auth.creating')}</> : t('auth.createBtn')}
          </button>
        </form>

        <Divider label={t('auth.orGoogle')} />
        {businessReady ? (
          <GoogleSignInButton onCredential={onGoogle} text="signup_with" />
        ) : (
          <p className="text-xs text-slate-400 text-center">{t('auth.googleNeedsFields')}</p>
        )}

        <p className="text-center text-sm text-slate-500">
          {t('auth.haveAccount')} <Link to="/login" className="text-blue-brand font-semibold hover:underline">{t('auth.loginLink')}</Link>
        </p>
      </div>
    </AuthShell>
  );
}
