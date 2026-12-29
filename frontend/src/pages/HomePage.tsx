import { Link } from 'react-router-dom';
import {
  ArrowRight, BarChart3, Box, ChevronRight, RefreshCw, Recycle, Search, Shield,
  ShoppingBag, TrendingUp, Users, Wrench, Zap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { marketApi } from '../api/products';
import { useLang } from '../contexts/LanguageContext';
import type { TranslationKey } from '../i18n/translations';
import { handles } from '../data/bangladesh';
import { useRepairShops } from '../hooks/useRepairs';
import ProductCard from '../components/ProductCard';
import hero from '../assets/hero.png';

function SectionHeading({ eyebrow, title, center = false }: { eyebrow: TranslationKey; title: TranslationKey; center?: boolean }) {
  const { t } = useLang();
  return (
    <div className={center ? 'text-center' : ''}>
      <p className="text-xs font-bold tracking-[.18em] uppercase text-cyan-brand">{t(eyebrow)}</p>
      <h2 className="mt-2 text-2xl md:text-3xl font-bold text-navy-brand">{t(title)}</h2>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: ReactNode; title: TranslationKey; desc: TranslationKey }) {
  const { t } = useLang();
  return (
    <div className="bg-[#F8FBFF] border border-slate-100 rounded-2xl p-5 card-hover">
      <div className="w-10 h-10 rounded-xl bg-bg-soft text-blue-brand flex items-center justify-center">{icon}</div>
      <h3 className="mt-4 font-semibold text-slate-800">{t(title)}</h3>
      <p className="mt-1 text-sm text-slate-500">{t(desc)}</p>
    </div>
  );
}

function Hero() {
  const { t } = useLang();
  const stats: { value: string; key: TranslationKey }[] = [
    { value: '50K+', key: 'stats.products' },
    { value: '12K+', key: 'stats.customers' },
    { value: '2K+', key: 'stats.sellers' },
    { value: '500+', key: 'stats.shops' },
    { value: '1.5K+', key: 'stats.repairs' },
  ];
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#2B5FA8] via-[#5D93D3] to-[#CFE6FA]">
      <img
        src={hero}
        alt=""
        aria-hidden="true"
        className="absolute right-0 top-0 h-full w-auto max-w-none object-cover opacity-95 hidden md:block"
        style={{ maskImage: 'linear-gradient(to right, transparent 0%, black 25%)', WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 25%)' }}
      />
      <div className="relative max-w-7xl mx-auto px-4 py-20 md:py-28">
        <div className="max-w-xl">
          <span className="inline-flex items-center gap-2 bg-white/15 border border-white/25 text-white text-xs font-medium px-3 py-1 rounded-full backdrop-blur">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-brand" /> {t('hero.badge')}
          </span>
          <h1 className="mt-5 text-4xl md:text-6xl font-extrabold leading-[1.1] text-white">
            {t('hero.title1')}
            <br />
            {t('hero.title2')}
          </h1>
          <p className="mt-5 text-white/85 text-base md:text-lg max-w-md">{t('hero.subtitle')}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/marketplace" className="gradient-accent text-white rounded-[10px] px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2 shadow-lg shadow-cyan-900/20">
              {t('hero.explore')} <ArrowRight size={16} />
            </Link>
            <Link to="/signup?role=seller" className="bg-white/15 border border-white/30 text-white rounded-[10px] px-5 py-2.5 text-sm font-semibold backdrop-blur hover:bg-white/25">
              {t('hero.startSelling')}
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-3">
            {stats.map((s) => (
              <div key={s.key} className="bg-white/12 border border-white/25 backdrop-blur-md rounded-xl px-4 py-2.5 min-w-24 text-center">
                <p className="text-lg font-bold text-white">{s.value}</p>
                <p className="text-[11px] text-white/75">{t(s.key)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Lifecycle() {
  const { t } = useLang();
  const steps: { icon: ReactNode; title: TranslationKey; desc: TranslationKey; color: string }[] = [
    { icon: <ShoppingBag size={22} />, title: 'life.buy', desc: 'life.buy.desc', color: '#00C6D7' },
    { icon: <Zap size={22} />, title: 'life.use', desc: 'life.use.desc', color: '#3B82F6' },
    { icon: <Wrench size={22} />, title: 'life.repair', desc: 'life.repair.desc', color: '#7C5CE0' },
    { icon: <TrendingUp size={22} />, title: 'life.resell', desc: 'life.resell.desc', color: '#00A89D' },
    { icon: <Recycle size={22} />, title: 'life.reuse', desc: 'life.reuse.desc', color: '#38BDF8' },
  ];
  return (
    <section id="how-it-works" className="bg-gradient-to-br from-[#0A1F4E] via-navy-brand to-[#0A2A6B] py-16">
      <div className="max-w-6xl mx-auto px-4">
        <p className="text-center text-xs font-bold tracking-[.18em] uppercase text-cyan-brand">{t('life.eyebrow')}</p>
        <h2 className="mt-2 text-center text-2xl md:text-3xl font-bold text-white">{t('life.title')}</h2>
        <div className="mt-10 grid grid-cols-2 md:grid-cols-5 gap-6">
          {steps.map((s, i) => (
            <div key={s.title} className="relative text-center">
              <div
                className="mx-auto w-16 h-16 rounded-full flex items-center justify-center border-2"
                style={{ borderColor: s.color, color: s.color, background: `${s.color}18` }}
              >
                {s.icon}
              </div>
              <h3 className="mt-3 font-semibold text-white">{t(s.title)}</h3>
              <p className="mt-1 text-xs text-slate-300/80 max-w-40 mx-auto">{t(s.desc)}</p>
              {i < steps.length - 1 && (
                <ChevronRight size={18} className="hidden md:block absolute top-6 -right-4 text-slate-500" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Marketplace() {
  const { t } = useLang();
  const { data, isLoading } = useQuery({ queryKey: ['products', 'featured'], queryFn: () => marketApi.search({ size: 8 }) });
  return (
    <section className="max-w-7xl mx-auto px-4 py-16">
      <div className="flex items-end justify-between gap-4">
        <SectionHeading eyebrow="market.eyebrow" title="market.title" />
        <Link to="/marketplace" className="btn-secondary hidden sm:inline-flex">
          {t('market.viewAll')} <ArrowRight size={15} />
        </Link>
      </div>
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isLoading && Array.from({ length: 4 }, (_, i) => <div key={i} className="h-72 rounded-2xl bg-slate-100 animate-pulse" />)}
        {data?.items.map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {!isLoading && !data?.items.length && (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-slate-500">{t('mp.empty')}</p>
      )}
      <div className="mt-8 text-center">
        <Link to="/marketplace" className="btn-primary">{t('market.viewAll')} <ArrowRight size={15} /></Link>
      </div>
    </section>
  );
}

const repairCategories = [
  { key: 'repair.smartphone', expertise: 'Smartphones', image: '/images/repairs/smartphone.jpg' },
  { key: 'repair.laptop', expertise: 'Laptops & Computers', image: '/images/repairs/laptop.jpg' },
  { key: 'repair.appliance', expertise: 'Home Appliances', image: '/images/repairs/appliance.jpg' },
] as const;

function RepairServices() {
  const { t } = useLang();
  const shops = useRepairShops();
  const chips: TranslationKey[] = ['repair.smartphone', 'repair.laptop', 'repair.electronics', 'repair.appliance', 'repair.bike', 'repair.furniture'];
  return (
    <section className="bg-gradient-to-br from-[#F0F7FF] to-[#EAF2FF] py-16">
      <div className="max-w-7xl mx-auto px-4 grid lg:grid-cols-2 gap-10 items-center">
        <div>
          <SectionHeading eyebrow="repair.eyebrow" title="repair.title" />
          <p className="mt-3 text-slate-500">{t('repair.subtitle')}</p>
          <div className="mt-6 grid grid-cols-2 gap-3 max-w-md">
            {chips.map((c) => (
              <Link key={c} to="/repair-marketplace" className="bg-white border border-slate-100 rounded-xl px-3 py-2.5 text-sm text-slate-700 flex items-center gap-2 hover:border-cyan-brand">
                <Wrench size={14} className="text-blue-brand" /> {t(c)}
              </Link>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/repair-marketplace" className="btn-primary"><Search size={15} /> {t('repair.find')}</Link>
            <Link to="/repairs/new" className="btn-secondary">{t('repair.request')}</Link>
          </div>
        </div>
        <div className="space-y-4">
          {repairCategories.map((r) => (
            <Link key={r.key} to={`/repair-marketplace?expertise=${encodeURIComponent(r.expertise)}`} className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-4 card-hover">
              <img src={r.image} alt="" className="w-14 h-14 rounded-xl object-cover" />
              <div className="flex-1">
                <h3 className="font-semibold text-slate-800">{t(r.key)}</h3>
                {shops.data && <p className="text-xs text-slate-500">{shops.data.filter((s) => handles(s.expertise, r.expertise)).length} {t('repair.available')}</p>}
              </div>
              <ChevronRight size={18} className="text-slate-300" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { t } = useLang();
  return (
    <>
      <Hero />

      <section className="max-w-7xl mx-auto px-4 py-16">
        <SectionHeading eyebrow="what.eyebrow" title="what.title" center />
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <FeatureCard icon={<ShoppingBag size={18} />} title="what.buy.title" desc="what.buy.desc" />
          <FeatureCard icon={<TrendingUp size={18} />} title="what.sell.title" desc="what.sell.desc" />
          <FeatureCard icon={<Wrench size={18} />} title="what.repair.title" desc="what.repair.desc" />
          <FeatureCard icon={<RefreshCw size={18} />} title="what.refurb.title" desc="what.refurb.desc" />
          <FeatureCard icon={<Box size={18} />} title="what.inventory.title" desc="what.inventory.desc" />
          <FeatureCard icon={<Users size={18} />} title="what.discover.title" desc="what.discover.desc" />
        </div>
      </section>

      <Lifecycle />
      <Marketplace />
      <RepairServices />

      <section className="max-w-7xl mx-auto px-4 py-16">
        <SectionHeading eyebrow="why.eyebrow" title="why.title" center />
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {([
            [<Shield size={18} />, 'why.verified.title', 'why.verified.desc'],
            [<Wrench size={18} />, 'why.pro.title', 'why.pro.desc'],
            [<RefreshCw size={18} />, 'why.reuse.title', 'why.reuse.desc'],
            [<BarChart3 size={18} />, 'why.pricing.title', 'why.pricing.desc'],
            [<Shield size={18} />, 'why.payments.title', 'why.payments.desc'],
            [<Box size={18} />, 'why.tracking.title', 'why.tracking.desc'],
          ] as [ReactNode, TranslationKey, TranslationKey][]).map(([icon, title, desc]) => (
            <div key={title} className="bg-[#F8FBFF] border border-slate-100 rounded-2xl p-5 card-hover">
              <div className="w-9 h-9 rounded-lg gradient-accent text-white flex items-center justify-center">{icon}</div>
              <h3 className="mt-4 font-semibold text-slate-800">{t(title)}</h3>
              <p className="mt-1 text-sm text-slate-500">{t(desc)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-gradient-to-br from-[#0A1F4E] via-navy-brand to-blue-brand py-16 text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-2xl md:text-4xl font-extrabold text-white">{t('cta.title')}</h2>
          <p className="mt-3 text-slate-200">{t('cta.subtitle')}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/marketplace" className="gradient-accent text-white rounded-[10px] px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2">
              {t('hero.explore')} <ArrowRight size={16} />
            </Link>
            <Link to="/signup" className="border border-white/40 text-white rounded-[10px] px-5 py-2.5 text-sm font-semibold hover:bg-white/10">
              {t('cta.create')}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
