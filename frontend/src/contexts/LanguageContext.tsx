import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { translations, type TranslationKey } from '../i18n/translations';

export type Lang = 'en' | 'bn';

interface LanguageContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: TranslationKey) => string;
  /** For keys built at runtime (e.g. error codes): returns the fallback when the key does not exist. */
  tx: (key: string, fallback: string) => string;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('lang') as Lang) || 'en');

  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.body.classList.toggle('lang-bn', lang === 'bn');
    document.documentElement.lang = lang;
  }, [lang]);

  const t = (key: TranslationKey) => translations[lang][key] ?? translations.en[key] ?? key;

  const tx = (key: string, fallback: string) =>
    key in translations.en ? t(key as TranslationKey) : fallback;

  return <LanguageContext.Provider value={{ lang, setLang, t, tx }}>{children}</LanguageContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider');
  return ctx;
}
