import { Link } from 'react-router-dom';
import { ExternalLink, Globe, Mail } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import Logo from './Logo';

const columns: { title: TranslationKey; links: { key: TranslationKey; to: string }[] }[] = [
  {
    title: 'footer.platform',
    links: [
      { key: 'nav.marketplace', to: '/marketplace' },
      { key: 'footer.sell', to: '/signup' },
      { key: 'nav.repair', to: '/repair-marketplace' },
      { key: 'footer.refurbishment', to: '/refurbished' },
      { key: 'footer.inventory', to: '/login' },
    ],
  },
  {
    title: 'footer.company',
    links: [
      { key: 'nav.about', to: '/about' },
      { key: 'nav.howItWorks', to: '/#how-it-works' },
      { key: 'footer.careers', to: '/about' },
      { key: 'footer.contact', to: '/support' },
    ],
  },
  {
    title: 'footer.resources',
    links: [
      { key: 'footer.docs', to: '/support' },
      { key: 'footer.guides', to: '/support' },
      { key: 'footer.support', to: '/support' },
      { key: 'footer.faqs', to: '/support' },
    ],
  },
  {
    title: 'footer.legal',
    links: [
      { key: 'footer.privacy', to: '/legal/privacy' },
      { key: 'footer.terms', to: '/legal/terms' },
      { key: 'footer.refund', to: '/legal/refund' },
    ],
  },
];

export default function Footer() {
  const { lang, setLang, t } = useLang();

  return (
    <footer className="bg-[#0A1F4E] text-slate-300">
      <div className="max-w-7xl mx-auto px-4 pt-14 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          <div className="col-span-2 md:col-span-1">
            <Logo light />
            <p className="mt-4 text-sm text-slate-400 max-w-56">{t('footer.tagline')}</p>
            <div className="mt-4 flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="w-8 h-8 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center">
                  <ExternalLink size={14} />
                </span>
              ))}
            </div>
          </div>
          {columns.map((c) => (
            <div key={c.title}>
              <h4 className="text-white font-semibold text-sm mb-3">{t(c.title)}</h4>
              <ul className="space-y-2">
                {c.links.map((l) => (
                  <li key={l.key}>
                    <Link to={l.to} className="text-sm text-slate-400 hover:text-cyan-brand">{t(l.key)}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 pt-6 border-t border-white/10 flex flex-wrap items-center gap-3">
          <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
            <input
              type="email"
              placeholder={t('footer.newsletter')}
              className="bg-white/5 border border-white/15 rounded-lg px-3 py-2 text-sm w-56 placeholder:text-slate-500 focus:outline-none focus:border-cyan-brand"
            />
            <button className="gradient-accent text-white rounded-lg px-4" aria-label="Subscribe"><Mail size={16} /></button>
          </form>
          <button
            onClick={() => setLang(lang === 'en' ? 'bn' : 'en')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 border border-white/15 text-sm"
          >
            <Globe size={14} /> {lang === 'en' ? 'বাংলা' : 'English'}
          </button>
          <p className="ml-auto text-xs text-slate-500">© {new Date().getFullYear()} ATOM DROPS. {t('footer.rights')}</p>
        </div>
      </div>
    </footer>
  );
}
