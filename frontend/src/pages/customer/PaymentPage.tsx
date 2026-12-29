import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Hourglass } from 'lucide-react';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { orderApi } from '../../api/orders';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { formatTaka } from '../../types/product';

/** Shown after an order is placed. Online payment is not connected yet, so nothing is charged here. */
export default function PaymentPage() {
  const { checkoutId = '' } = useParams();
  const { t, tx } = useLang();
  const { data, error, isLoading } = useQuery({ queryKey: ['checkout', checkoutId], queryFn: () => orderApi.checkout(checkoutId) });

  if (isLoading) return <FullPageSpinner />;
  return (
    <section className="max-w-xl mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-100 p-6 sm:p-8 text-center">
        {!data ? (
          <p className="text-slate-600">{tx(`err.${errorInfo(error).code}`, t('err.SERVER_ERROR'))}</p>
        ) : (
          <>
            <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 size={18} /> {t('pay.received')}</p>
            <span className="mt-6 mx-auto w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 grid place-items-center"><Hourglass size={30} /></span>
            <h1 className="mt-4 text-2xl font-extrabold text-navy-brand">{t('pay.title')}</h1>
            <p className="mt-2 text-sm text-slate-600">{t('pay.desc')}</p>
            <dl className="mt-6 rounded-xl bg-bg-soft p-4 text-sm space-y-2">
              {data.orders.map((o) => (
                <div key={o.id} className="flex justify-between gap-4 text-left">
                  <dt className="text-slate-600 min-w-0 break-words"><strong className="text-slate-800">{o.number}</strong> · {o.shopName}</dt>
                  <dd className="font-medium text-slate-800">{formatTaka(o.total)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-4 border-t border-slate-200 pt-2 font-bold">
                <dt className="text-slate-700">{t('cart.total')}</dt><dd className="text-blue-brand">{formatTaka(data.total)}</dd>
              </div>
            </dl>
          </>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/orders" className="btn-primary">{t('ord.mine')}</Link>
          <Link to="/marketplace" className="btn-secondary">{t('ord.continue')}</Link>
        </div>
      </div>
    </section>
  );
}
