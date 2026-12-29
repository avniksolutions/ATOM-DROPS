import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ShoppingCart, Store, Trash2 } from 'lucide-react';
import { FormError } from '../../components/FormField';
import { ProductThumb } from '../../components/ProductCard';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import QuantityPicker from '../../components/QuantityPicker';
import { cartApi } from '../../api/orders';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { useCart } from '../../hooks/useCart';
import { blocked, type Cart, type CartLine } from '../../types/order';
import { formatTaka } from '../../types/product';

export default function CartPage() {
  const { t, tx } = useLang();
  const qc = useQueryClient();
  const cart = useCart();
  const change = useMutation({
    mutationFn: (run: () => Promise<Cart>) => run(),
    onSuccess: (data) => qc.setQueryData(['cart'], data),
    onError: () => qc.invalidateQueries({ queryKey: ['cart'] }),
  });

  if (cart.isLoading) return <FullPageSpinner />;
  const failure = cart.error ?? change.error;
  const info = failure && errorInfo(failure);
  const items = cart.data?.items ?? [];
  const shops = [...new Map(items.map((i) => [i.shopId, i.shopName]))];
  const canOrder = items.length > 0 && !items.some(blocked);

  return (
    <section className="max-w-5xl mx-auto px-4 py-8 space-y-5">
      <h1 className="text-2xl font-extrabold text-navy-brand">{t('cart.title')}</h1>
      <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />
      {cart.isError && <button onClick={() => cart.refetch()} className="btn-secondary">{t('mp.retry')}</button>}

      {cart.data && items.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 py-16 px-4 text-center">
          <ShoppingCart size={38} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-600">{t('cart.empty')}</p>
          <Link to="/marketplace" className="btn-primary mt-5">{t('status.browse')}</Link>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid lg:grid-cols-[minmax(0,1fr)_300px] gap-6 items-start">
          <div className="space-y-4">
            {shops.map(([id, name]) => (
              <section key={id} className="bg-white rounded-2xl border border-slate-100 p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700 break-words"><Store size={16} className="text-teal-brand shrink-0" /> {name}</h2>
                <ul className="mt-2 divide-y divide-slate-100">
                  {items.filter((i) => i.shopId === id).map((i) => (
                    <Line key={i.productId} line={i} busy={change.isPending} onChange={(run) => change.mutate(run)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <aside className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4 lg:sticky lg:top-22">
            <div className="flex items-baseline justify-between">
              <span className="text-slate-600">{t('cart.total')} ({cart.data!.count})</span>
              <span className="text-xl font-extrabold text-blue-brand">{formatTaka(cart.data!.total)}</span>
            </div>
            {shops.length > 1 && <p className="text-xs text-slate-500">{t('cart.split')}</p>}
            {canOrder ? (
              <Link to="/checkout" className="btn-primary w-full justify-center h-12">{t('cart.checkout')} <ArrowRight size={16} /></Link>
            ) : (
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">{t('cart.fix')}</p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}

function Line({ line: i, busy, onChange }: { line: CartLine; busy: boolean; onChange: (run: () => Promise<Cart>) => void }) {
  const { t } = useLang();
  return (
    <li className="py-4 flex flex-wrap items-center gap-4">
      <ProductThumb src={i.image} alt="" className="w-20 h-16 rounded-lg shrink-0" />
      <div className="flex-1 min-w-[150px]">
        <Link to={`/product/${i.productId}`} className="text-sm font-semibold text-slate-800 hover:text-blue-brand break-words">{i.name}</Link>
        <p className="text-sm font-bold text-blue-brand mt-0.5">{formatTaka(i.price)}</p>
        {blocked(i) && <p className="text-xs text-red-600 mt-0.5">{i.maxQuantity === 0 ? t('cart.unavailable') : `${t('cart.onlyLeft')} ${i.maxQuantity}`}</p>}
      </div>
      {i.maxQuantity > 0 && <QuantityPicker value={i.quantity} max={i.maxQuantity} disabled={busy} onChange={(n) => onChange(() => cartApi.setQuantity(i.productId, n))} />}
      <button
        disabled={busy}
        onClick={() => onChange(() => cartApi.remove(i.productId))}
        className="w-9 h-9 rounded-lg grid place-items-center text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-50"
        aria-label={`${t('pf.remove')}: ${i.name}`}
        title={t('pf.remove')}
      >
        <Trash2 size={16} />
      </button>
    </li>
  );
}
