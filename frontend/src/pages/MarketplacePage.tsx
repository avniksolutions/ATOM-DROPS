import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, PackageSearch, Search, SlidersHorizontal, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { SelectInput, TextInput } from '../components/FormField';
import { marketApi } from '../api/products';
import { errorInfo } from '../api/client';
import { districts } from '../data/bangladesh';
import { useLang } from '../contexts/LanguageContext';
import { categories, conditions } from '../types/product';

const filterKeys = ['q', 'category', 'condition', 'district', 'minPrice', 'maxPrice', 'refurbished'] as const;

/** All filters live in the URL, so a search can be shared and the back button works. */
export default function MarketplacePage() {
  const { t, tx } = useLang();
  const [params, setParams] = useSearchParams();
  const [showFilters, setShowFilters] = useState(false);
  const value = (k: string) => params.get(k) ?? '';
  const page = Math.max(Number(value('page')) || 1, 1);

  const set = (k: string, v: string) =>
    setParams((old) => {
      const next = new URLSearchParams(old);
      if (v) next.set(k, v);
      else next.delete(k);
      if (k !== 'page') next.delete('page');
      return next;
    }, { replace: k !== 'page' });

  const query = Object.fromEntries([...filterKeys, 'sort'].map((k) => [k, value(k) || undefined]));
  const products = useQuery({
    queryKey: ['products', 'search', query, page],
    queryFn: () => marketApi.search({ ...query, page: page - 1, size: 12 }),
    placeholderData: keepPreviousData,
  });
  const counts = useQuery({ queryKey: ['products', 'categories'], queryFn: marketApi.categories });

  const active = filterKeys.filter((k) => value(k)).length;
  const goTo = (p: number) => {
    set('page', p > 1 ? String(p) : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const total = counts.data ? Object.values(counts.data).reduce((a, b) => a + b, 0) : undefined;
  const categoryButton = (key: string, label: string, count?: number) => (
    <button
      key={key}
      onClick={() => set('category', key)}
      aria-pressed={value('category') === key}
      className={`w-full flex justify-between items-center rounded-lg px-3 py-1.5 text-sm text-left ${value('category') === key ? 'bg-bg-soft text-blue-brand font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}
    >
      {label} <span className="text-xs text-slate-500">{count ?? ''}</span>
    </button>
  );

  return (
    <section className="max-w-7xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-extrabold text-navy-brand">{t('market.title')}</h1>
      <p className="mt-1 text-slate-500">{t('mp.sub')}</p>

      <div className="mt-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <DebouncedInput value={value('q')} onChange={(v) => set('q', v)} placeholder={t('mp.search')} className="!pl-10" />
        </div>
        <button onClick={() => setShowFilters(!showFilters)} aria-expanded={showFilters} className="btn-secondary lg:!hidden">
          <SlidersHorizontal size={16} /> {t('mp.filters')} {active > 0 && `(${active})`}
        </button>
        <div className="w-48">
          <SelectInput aria-label={t('mp.sort')} value={value('sort') || 'newest'} onChange={(e) => set('sort', e.target.value === 'newest' ? '' : e.target.value)}>
            <option value="newest">{t('mp.newest')}</option>
            <option value="price_asc">{t('mp.priceLow')}</option>
            <option value="price_desc">{t('mp.priceHigh')}</option>
          </SelectInput>
        </div>
      </div>

      <div className="mt-6 grid lg:grid-cols-[250px_1fr] gap-6 items-start">
        <aside className={`${showFilters ? '' : 'hidden'} lg:block bg-white rounded-2xl border border-slate-100 p-4 space-y-5`}>
          <div>
            <h2 className="text-sm font-bold text-navy-brand mb-2">{t('mp.category')}</h2>
            {categoryButton('', t('mp.all'), total)}
            {categories.map((c) => categoryButton(c, t(`cat.${c}`), counts.data?.[c]))}
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm font-bold text-navy-brand">{t('mp.condition')}</span>
            <SelectInput className="!text-slate-800" value={value('condition')} onChange={(e) => set('condition', e.target.value)}>
              <option value="">{t('mp.any')}</option>
              {conditions.map((c) => <option key={c} value={c}>{t(`cond.${c}`)}</option>)}
            </SelectInput>
          </label>
          <label className="block space-y-1.5">
            <span className="text-sm font-bold text-navy-brand">{t('auth.district')}</span>
            <SelectInput className="!text-slate-800" value={value('district')} onChange={(e) => set('district', e.target.value)}>
              <option value="">{t('mp.allBangladesh')}</option>
              {districts.map((d) => <option key={d}>{d}</option>)}
            </SelectInput>
          </label>
          <fieldset className="space-y-1.5">
            <legend className="text-sm font-bold text-navy-brand mb-1.5">{t('mp.price')}</legend>
            <div className="grid grid-cols-2 gap-2">
              <DebouncedInput numeric aria-label={t('mp.min')} placeholder={t('mp.min')} value={value('minPrice')} onChange={(v) => set('minPrice', v)} />
              <DebouncedInput numeric aria-label={t('mp.max')} placeholder={t('mp.max')} value={value('maxPrice')} onChange={(v) => set('maxPrice', v)} />
            </div>
          </fieldset>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-blue-brand" checked={value('refurbished') === 'true'} onChange={(e) => set('refurbished', e.target.checked ? 'true' : '')} />
            {t('mp.refurbishedOnly')}
          </label>
          {active > 0 && (
            <button onClick={() => setParams({})} className="inline-flex items-center gap-1 text-sm text-red-600 hover:underline"><X size={14} /> {t('mp.clear')}</button>
          )}
        </aside>

        <div aria-busy={products.isFetching}>
          <p className="text-sm text-slate-500 mb-3 min-h-5">{products.data && `${products.data.total} ${t('mp.found')}`}</p>
          {products.isLoading ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }, (_, i) => <div key={i} className="h-72 rounded-2xl bg-slate-100 animate-pulse" />)}
            </div>
          ) : products.isError ? (
            <div className="bg-white rounded-2xl border border-slate-100 py-16 text-center space-y-4">
              <p className="text-slate-600">{tx(`err.${errorInfo(products.error).code}`, t('err.SERVER_ERROR'))}</p>
              <button onClick={() => products.refetch()} className="btn-secondary">{t('mp.retry')}</button>
            </div>
          ) : products.data!.items.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 py-16 px-4 text-center">
              <PackageSearch size={36} className="mx-auto text-slate-300" />
              <p className="mt-3 font-semibold text-navy-brand">{t(active ? 'mp.noMatch' : 'mp.empty')}</p>
              {active > 0 && <button onClick={() => setParams({})} className="btn-secondary mt-4">{t('mp.clear')}</button>}
            </div>
          ) : (
            <div className={`grid sm:grid-cols-2 xl:grid-cols-3 gap-4 transition-opacity ${products.isPlaceholderData ? 'opacity-60' : ''}`}>
              {products.data!.items.map((p) => <ProductCard key={p.id} product={p} />)}
            </div>
          )}

          {!!products.data && products.data.totalPages > 1 && (
            <nav className="mt-8 flex items-center justify-center gap-3" aria-label={t('mp.pages')}>
              <button disabled={page <= 1} onClick={() => goTo(page - 1)} className="btn-secondary !px-3 disabled:opacity-40" aria-label={t('mp.prev')}><ChevronLeft size={16} /></button>
              <span className="text-sm text-slate-600">{page} / {products.data.totalPages}</span>
              <button disabled={page >= products.data.totalPages} onClick={() => goTo(page + 1)} className="btn-secondary !px-3 disabled:opacity-40" aria-label={t('mp.next')}><ChevronRight size={16} /></button>
            </nav>
          )}
        </div>
      </div>
    </section>
  );
}

function DebouncedInput({ value, onChange, numeric, ...rest }: { value: string; onChange: (v: string) => void; numeric?: boolean; placeholder?: string; className?: string; 'aria-label'?: string }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  useEffect(() => {
    if (text.trim() === value) return;
    const timer = setTimeout(() => onChange(text.trim()), 350);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  return (
    <TextInput
      {...rest}
      aria-label={rest['aria-label'] ?? rest.placeholder}
      inputMode={numeric ? 'numeric' : undefined}
      value={text}
      onChange={(e) => setText(numeric ? e.target.value.replace(/\D/g, '').slice(0, 9) : e.target.value)}
    />
  );
}
