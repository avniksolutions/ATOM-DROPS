import { Link } from 'react-router-dom';
import { Construction } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

export default function ComingSoonPage() {
  const { t } = useLang();
  return (
    <section className="max-w-xl mx-auto px-4 py-28 text-center">
      <div className="mx-auto w-14 h-14 rounded-2xl bg-bg-soft text-blue-brand flex items-center justify-center">
        <Construction size={26} />
      </div>
      <h1 className="mt-5 text-2xl font-bold text-navy-brand">{t('soon.title')}</h1>
      <p className="mt-2 text-slate-500">{t('soon.desc')}</p>
      <Link to="/" className="btn-primary mt-6">{t('soon.back')}</Link>
    </section>
  );
}
