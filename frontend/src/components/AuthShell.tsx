import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Globe, ScrollText, Wrench } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import Logo from './Logo';

/** Split layout used by Login and Signup: brand panel on the left, form on the right. */
export default function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  const { lang, setLang, t } = useLang();
  const points = [
    { icon: BadgeCheck, key: 'auth.brandPoint1' },
    { icon: Wrench, key: 'auth.brandPoint2' },
    { icon: ScrollText, key: 'auth.brandPoint3' },
  ] as const;

  return (
    <div className="min-h-screen grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] bg-bg-soft">
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col justify-between gradient-primary text-white p-10 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/10" />
        <div className="absolute bottom-10 -left-16 w-56 h-56 rounded-full bg-cyan-brand/20" />
        <Link to="/" className="relative"><Logo light /></Link>
        <div className="relative space-y-6 max-w-md">
          <h2 className="text-3xl font-extrabold leading-tight">{t('auth.brandTitle')}</h2>
          <p className="text-white/80">{t('auth.brandSub')}</p>
          <ul className="space-y-3">
            {points.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-3 bg-white/10 backdrop-blur rounded-xl px-4 py-3">
                <span className="w-9 h-9 rounded-lg bg-white/15 grid place-items-center"><Icon size={18} /></span>
                <span className="text-sm">{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/60">© {new Date().getFullYear()} ATOM DROPS</p>
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between px-5 sm:px-8 py-4">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-brand">
            <ArrowLeft size={16} /> {t('auth.backHome')}
          </Link>
          <button
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-600 hover:border-blue-brand"
          >
            <Globe size={14} /> {lang === 'en' ? 'বাংলা' : 'English'}
          </button>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 pb-10">
          <div className={`w-full ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
            <Link to="/" className="lg:hidden flex justify-center mb-6"><Logo /></Link>
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
