import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Boxes, CheckCircle2, FileEdit, Plus, Wallet, XCircle, type LucideIcon } from 'lucide-react';
import { ProductThumb } from '../../components/ProductCard';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { sellerApi } from '../../api/products';
import { errorInfo } from '../../api/client';
import { useAuth } from '../../contexts/AuthContext';
import { useLang } from '../../contexts/LanguageContext';
import { formatTaka, type ProductSummary, type SellerDashboard } from '../../types/product';

export default function SellerDashboardPage() {
  const { t, tx } = useLang();
  const { user } = useAuth();
  const { data: d, isLoading, error, refetch } = useQuery({ queryKey: ['seller', 'dashboard'], queryFn: sellerApi.dashboard });

  if (isLoading) return <FullPageSpinner />;
  if (!d) {
    return (
      <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center space-y-4">
        <p>{tx(`err.${errorInfo(error).code}`, t('err.SERVER_ERROR'))}</p>
        <button onClick={() => refetch()} className="btn-secondary">{t('mp.retry')}</button>
      </div>
    );
  }

  const cards: { label: string; value: string | number; icon: LucideIcon; tone: string }[] = [
    { label: t('sd.published'), value: d.published, icon: CheckCircle2, tone: 'bg-emerald-50 text-emerald-600' },
    { label: t('sd.drafts'), value: d.drafts, icon: FileEdit, tone: 'bg-slate-100 text-slate-600' },
    { label: t('sd.units'), value: d.units, icon: Boxes, tone: 'bg-blue-50 text-blue-brand' },
    { label: t('sd.value'), value: formatTaka(d.inventoryValue), icon: Wallet, tone: 'bg-cyan-50 text-cyan-700' },
    { label: t('sd.lowStock'), value: d.lowStock, icon: AlertTriangle, tone: 'bg-amber-50 text-amber-600' },
    { label: t('sp.outOfStock'), value: d.outOfStock, icon: XCircle, tone: 'bg-red-50 text-red-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="gradient-primary rounded-2xl p-6 text-white flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-white/80 text-sm">{t('dash.welcome')}, {user?.fullName}</p>
          <h1 className="text-2xl font-extrabold break-words">{user?.businessName}</h1>
        </div>
        <Link to="/dashboard/seller/products/new" className="bg-white text-blue-brand rounded-[10px] px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-1.5"><Plus size={16} /> {t('sl.add')}</Link>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center gap-3">
            <span className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${tone}`}><Icon size={20} /></span>
            <div className="min-w-0">
              <p className="text-lg sm:text-xl font-extrabold text-navy-brand leading-tight break-words">{value}</p>
              <p className="text-xs text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {d.published + d.drafts === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-200 py-14 px-4 text-center space-y-4">
          <p className="text-slate-600">{t('sp.empty')}</p>
          <Link to="/dashboard/seller/products/new" className="btn-primary"><Plus size={16} /> {t('sl.add')}</Link>
        </div>
      ) : (
        <div className="grid xl:grid-cols-2 gap-6 items-start">
          <CategoryBars categories={d.categories} />
          <ProductList title={t('sd.needsStock')} items={d.lowStockItems} empty={t('sd.stockFine')} detail={(p) => (
            <span className={`badge ${p.stock === 0 ? 'badge-error' : 'badge-warning'}`}>{p.stock === 0 ? t('sp.outOfStock') : `${p.stock} ${t('sd.left')}`}</span>
          )} />
          <ProductList title={t('sd.recent')} items={d.recent} empty="" detail={(p) => <span className="text-sm font-bold text-blue-brand">{formatTaka(p.price)}</span>} />
        </div>
      )}
    </div>
  );
}

/** One measure, so one colour; every bar carries its own number and doubles as the table view. */
function CategoryBars({ categories }: { categories: SellerDashboard['categories'] }) {
  const { t } = useLang();
  const max = Math.max(...categories.map((c) => c.products));
  return (
    <section className="bg-white rounded-2xl border border-slate-100 p-5">
      <h2 className="font-bold text-navy-brand">{t('sd.byCategory')}</h2>
      <table className="w-full mt-3 text-sm">
        <tbody>
          {categories.map((c) => (
            <tr key={c.category} title={`${t(`cat.${c.category}`)}: ${c.products} · ${t('sd.units')}: ${c.units}`} className="hover:bg-slate-50">
              <th scope="row" className="w-32 py-2 pr-3 text-left font-normal text-slate-600">{t(`cat.${c.category}`)}</th>
              <td className="py-2"><div className="h-3 rounded-r bg-blue-brand" style={{ width: `${(c.products / max) * 100}%` }} /></td>
              <td className="w-10 py-2 text-right font-semibold text-slate-800 tabular-nums">{c.products}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function ProductList({ title, items, empty, detail }: { title: string; items: ProductSummary[]; empty: string; detail: (p: ProductSummary) => ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-slate-100 p-5">
      <h2 className="font-bold text-navy-brand">{title}</h2>
      {items.length === 0 && <p className="mt-3 text-sm text-slate-500">{empty}</p>}
      <ul className="mt-2 divide-y divide-slate-100">
        {items.map((p) => (
          <li key={p.id}>
            <Link to={`/dashboard/seller/products/${p.id}/edit`} className="flex items-center gap-3 py-2.5 group">
              <ProductThumb src={p.image} alt="" className="w-12 h-10 rounded-lg shrink-0" />
              <span className="flex-1 min-w-0 truncate text-sm font-medium text-slate-700 group-hover:text-blue-brand">{p.name}</span>
              {detail(p)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
