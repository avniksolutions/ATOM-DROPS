import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, ChevronRight, MapPin, PackageX, ShieldCheck, ShoppingCart, Store } from 'lucide-react';
import ProductCard, { ConditionBadge, ProductThumb } from '../components/ProductCard';
import { FullPageSpinner } from '../components/ProtectedRoute';
import { marketApi } from '../api/products';
import { errorInfo } from '../api/client';
import { useLang } from '../contexts/LanguageContext';
import { formatTaka, type ProductDetail } from '../types/product';

export default function ProductDetailPage() {
  const { id = '' } = useParams();
  const { t, tx } = useLang();
  const product = useQuery({ queryKey: ['products', 'detail', id], queryFn: () => marketApi.get(id) });
  const similar = useQuery({ queryKey: ['products', 'similar', id], queryFn: () => marketApi.similar(id), enabled: product.isSuccess });

  if (product.isLoading) return <FullPageSpinner />;
  if (product.isError || !product.data) {
    const { code } = errorInfo(product.error);
    const missing = code === 'PRODUCT_NOT_FOUND' || code === 'BAD_REQUEST';
    return (
      <section className="max-w-xl mx-auto px-4 py-28 text-center">
        <PackageX size={40} className="mx-auto text-slate-300" />
        <h1 className="mt-4 text-xl font-bold text-navy-brand">{missing ? t('err.PRODUCT_NOT_FOUND') : tx(`err.${code}`, t('err.SERVER_ERROR'))}</h1>
        <Link to="/marketplace" className="btn-primary mt-6">{t('market.viewAll')}</Link>
      </section>
    );
  }

  const p = product.data;
  return (
    <section className="max-w-7xl mx-auto px-4 py-8">
      <nav className="flex flex-wrap items-center gap-1 text-sm text-slate-500">
        <Link to="/marketplace" className="hover:text-blue-brand">{t('market.title')}</Link> <ChevronRight size={14} />
        <Link to={`/marketplace?category=${p.category}`} className="hover:text-blue-brand">{t(`cat.${p.category}`)}</Link> <ChevronRight size={14} />
        <span className="text-slate-700">{p.name}</span>
      </nav>

      <div className="mt-5 grid lg:grid-cols-2 gap-8 items-start">
        <Gallery key={p.id} product={p} />
        <Info product={p} />
      </div>

      <div className="mt-8 grid lg:grid-cols-2 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h2 className="font-bold text-navy-brand">{t('pd.description')}</h2>
          <p className="mt-3 text-sm text-slate-600 leading-relaxed whitespace-pre-line break-words">{p.description}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <h2 className="font-bold text-navy-brand">{t('pd.specs')}</h2>
          <dl className="mt-3 text-sm divide-y divide-slate-100">
            {[...(p.brand ? [{ label: t('pf.brand'), value: p.brand }] : []), ...p.specs].map((s, i) => (
              <div key={i} className="flex justify-between gap-6 py-2.5"><dt className="text-slate-500">{s.label}</dt><dd className="font-medium text-slate-800 text-right break-words">{s.value}</dd></div>
            ))}
            {!p.brand && p.specs.length === 0 && <p className="text-slate-500">{t('pd.noSpecs')}</p>}
          </dl>
        </div>
      </div>

      {!!similar.data?.length && (
        <div className="mt-12">
          <h2 className="text-xl font-bold text-navy-brand">{t('pd.similar')}</h2>
          <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{similar.data.map((s) => <ProductCard key={s.id} product={s} />)}</div>
        </div>
      )}
    </section>
  );
}

function Gallery({ product: p }: { product: ProductDetail }) {
  const [index, setIndex] = useState(0);
  return (
    <div>
      <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-slate-100 border border-slate-100">
        <ProductThumb src={p.images[index]?.url ?? null} alt={p.name} className="w-full h-full !object-contain" />
      </div>
      {p.images.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {p.images.map((img, i) => (
            <button key={img.id} onClick={() => setIndex(i)} aria-label={`${i + 1} / ${p.images.length}`} aria-pressed={i === index} className={`w-20 h-16 rounded-lg overflow-hidden border-2 ${i === index ? 'border-blue-brand' : 'border-transparent'}`}>
              <img src={img.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Info({ product: p }: { product: ProductDetail }) {
  const { t, lang } = useLang();
  const off = p.originalPrice ? Math.round((1 - p.price / p.originalPrice) * 100) : 0;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <ConditionBadge condition={p.condition} />
        {p.refurbished && <span className="badge badge-purple">{t('market.refurbished')}</span>}
        {p.warrantyMonths > 0 && <span className="badge badge-success"><ShieldCheck size={12} /> {p.warrantyMonths} {t('pd.monthsWarranty')}</span>}
      </div>
      <h1 className="text-2xl md:text-3xl font-extrabold text-navy-brand break-words">{p.name}</h1>
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-3xl font-extrabold text-blue-brand">{formatTaka(p.price)}</span>
        {p.originalPrice && <s className="text-slate-400">{formatTaka(p.originalPrice)}</s>}
        {off > 0 && <span className="badge badge-success">-{off}%</span>}
      </div>
      <p className={`text-sm font-semibold ${p.stock > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
        {p.stock > 0 ? `${t('pd.inStock')} (${p.stock})` : t('sp.outOfStock')}
      </p>

      <div className="rounded-xl bg-bg-soft p-4 text-sm">
        <p className="font-semibold text-navy-brand">{t('mp.condition')}: {t(`cond.${p.condition}`)}</p>
        <p className="mt-1 text-slate-600">{t(`cond.${p.condition}.desc`)}</p>
        {p.conditionNotes && <p className="mt-2 text-slate-700 break-words"><span className="font-semibold">{t('pd.sellerNote')}:</span> {p.conditionNotes}</p>}
      </div>

      <div>
        <button disabled className="btn-primary w-full justify-center h-12 disabled:opacity-50 cursor-not-allowed"><ShoppingCart size={17} /> {t('pd.addToCart')}</button>
        <p className="mt-1.5 text-xs text-slate-500 text-center">{t('pd.cartSoon')}</p>
      </div>

      <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4">
        <span className="w-11 h-11 rounded-xl gradient-primary text-white grid place-items-center shrink-0"><Store size={20} /></span>
        <div className="min-w-0">
          <p className="font-semibold text-slate-800 flex items-center gap-1.5"><span className="truncate">{p.shop.name}</span> <BadgeCheck size={16} className="text-teal-brand shrink-0" aria-label={t('pd.verified')} /></p>
          <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-3">
            <span className="inline-flex items-center gap-1"><MapPin size={12} /> {p.district}</span>
            <span>{t('pd.memberSince')} {new Date(p.shop.memberSince).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { month: 'long', year: 'numeric' })}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
