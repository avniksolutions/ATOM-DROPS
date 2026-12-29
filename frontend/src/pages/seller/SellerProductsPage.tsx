import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Eye, EyeOff, Loader2, Package, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { ProductThumb } from '../../components/ProductCard';
import { FormError, SelectInput, TextInput } from '../../components/FormField';
import { sellerApi } from '../../api/products';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { formatTaka, type ProductSummary } from '../../types/product';

export default function SellerProductsPage() {
  const { t, tx } = useLang();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [deleting, setDeleting] = useState<ProductSummary | null>(null);

  const products = useQuery({ queryKey: ['seller', 'products'], queryFn: sellerApi.list });
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ['seller'] }), qc.invalidateQueries({ queryKey: ['products'] })]);
  const action = useMutation({ mutationFn: (run: () => Promise<unknown>) => run(), onSuccess: refresh, onSettled: () => setDeleting(null) });

  const needle = q.trim().toLowerCase();
  const list = (products.data ?? []).filter((p) => (!status || p.status === status) && p.name.toLowerCase().includes(needle));
  const failure = products.error ?? action.error;
  const info = failure && errorInfo(failure);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy-brand">{t('sl.products')}</h1>
        <Link to="/dashboard/seller/products/new" className="btn-primary"><Plus size={16} /> {t('sl.add')}</Link>
      </div>
      <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />

      <div className="bg-white rounded-2xl border border-slate-100">
        <div className="flex flex-wrap gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('sp.search')} aria-label={t('sp.search')} className="!pl-10" />
          </div>
          <div className="w-44">
            <SelectInput className="!text-slate-800" value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t('admin.colStatus')}>
              <option value="">{t('admin.allStatus')}</option>
              <option value="PUBLISHED">{t('ps.PUBLISHED')}</option>
              <option value="DRAFT">{t('ps.DRAFT')}</option>
            </SelectInput>
          </div>
        </div>

        {products.isLoading ? (
          <p className="py-16 text-center text-blue-brand"><Loader2 className="animate-spin inline" /></p>
        ) : list.length === 0 ? (
          <div className="py-16 px-4 text-center">
            <Package size={36} className="mx-auto text-slate-300" />
            <p className="mt-3 text-slate-600">{t(products.data?.length ? 'mp.noMatch' : 'sp.empty')}</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((p) => (
              <li key={p.id} className="p-4 flex flex-wrap items-center gap-4">
                <ProductThumb src={p.image} alt="" className="w-16 h-14 rounded-lg shrink-0" />
                <div className="flex-1 min-w-[160px]">
                  <p className="font-semibold text-slate-800 break-words">{p.name}</p>
                  <p className="text-xs text-slate-500">{t(`cat.${p.category}`)} · {t(`cond.${p.condition}`)}</p>
                  <p className="text-sm font-bold text-blue-brand mt-0.5">{formatTaka(p.price)}</p>
                </div>
                <StockEditor product={p} onSave={(n) => action.mutate(() => sellerApi.setStock(p.id, n))} />
                <span className={`badge ${p.status === 'PUBLISHED' ? 'badge-success' : 'badge-warning'}`}>{t(`ps.${p.status}`)}</span>
                {p.hidden && <span className="badge badge-error">{t('ac.hiddenByAdmin')}</span>}
                <div className="flex gap-1">
                  {p.status === 'PUBLISHED' && !p.hidden && <Link to={`/product/${p.id}`} className={iconBtn} title={t('sp.view')} aria-label={t('sp.view')}><ExternalLink size={16} /></Link>}
                  <button
                    className={iconBtn}
                    disabled={action.isPending}
                    onClick={() => action.mutate(() => sellerApi.setStatus(p.id, p.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'))}
                    title={t(p.status === 'PUBLISHED' ? 'sp.unpublish' : 'pf.publish')}
                    aria-label={t(p.status === 'PUBLISHED' ? 'sp.unpublish' : 'pf.publish')}
                  >
                    {p.status === 'PUBLISHED' ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                  <Link to={`/dashboard/seller/products/${p.id}/edit`} className={iconBtn} title={t('sp.edit')} aria-label={t('sp.edit')}><Pencil size={16} /></Link>
                  <button className={`${iconBtn} hover:!text-red-600 hover:!bg-red-50`} onClick={() => setDeleting(p)} title={t('sp.delete')} aria-label={t('sp.delete')}><Trash2 size={16} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {deleting && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center px-4" role="dialog" aria-modal="true" aria-labelledby="delete-title">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
            <h2 id="delete-title" className="text-lg font-bold text-navy-brand">{t('sp.deleteTitle')}</h2>
            <p className="text-sm text-slate-600 break-words">{deleting.name}. {t('sp.deleteDesc')}</p>
            <div className="flex justify-end gap-2">
              <button autoFocus onClick={() => setDeleting(null)} className="btn-secondary">{t('admin.cancel')}</button>
              <button disabled={action.isPending} onClick={() => action.mutate(() => sellerApi.remove(deleting.id))} className="rounded-[10px] bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50">{t('sp.delete')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const iconBtn = 'w-9 h-9 rounded-lg grid place-items-center text-slate-500 hover:text-blue-brand hover:bg-bg-soft disabled:opacity-50';

/** Saves when the field loses focus or Enter is pressed. */
function StockEditor({ product: p, onSave }: { product: ProductSummary; onSave: (n: number) => void }) {
  const { t } = useLang();
  const [text, setText] = useState(String(p.stock));
  useEffect(() => setText(String(p.stock)), [p.stock]);
  const save = () => {
    if (text === '') return setText(String(p.stock));
    if (Number(text) !== p.stock) onSave(Number(text));
  };
  return (
    <label className="text-xs text-slate-500">
      {t('sp.stock')}
      <input
        value={text}
        inputMode="numeric"
        onChange={(e) => setText(e.target.value.replace(/\D/g, '').slice(0, 5))}
        onBlur={save}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className={`ml-2 w-16 h-9 rounded-lg border text-center text-sm outline-none focus:border-blue-brand ${p.stock === 0 ? 'border-red-300 text-red-600' : p.stock <= 3 ? 'border-amber-300 text-amber-700' : 'border-slate-200 text-slate-800'}`}
      />
    </label>
  );
}
