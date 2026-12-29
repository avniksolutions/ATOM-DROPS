import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Check, Hourglass } from 'lucide-react';
import { ProductThumb } from './ProductCard';
import { useLang } from '../contexts/LanguageContext';
import { formatTaka } from '../types/product';
import { orderSteps, type Order, type OrderStatus } from '../types/order';

const statusBadge: Record<OrderStatus, string> = {
  PENDING: 'badge-warning', CONFIRMED: 'badge-info', SHIPPED: 'badge-purple', DELIVERED: 'badge-success', CANCELLED: 'badge-error',
};

export function PaymentBadge({ order }: { order: Order }) {
  const { t } = useLang();
  return order.paymentStatus === 'PAID'
    ? <span className="badge badge-success"><Check size={12} /> {t('pay.PAID')}</span>
    : <span className="badge badge-warning"><Hourglass size={12} /> {t('pay.PROCESSING')}</span>;
}

/** One order, as both the customer and the shop see it. */
export default function OrderCard({ order: o, title, children }: { order: Order; title: string; children?: ReactNode }) {
  const { t, lang } = useLang();
  return (
    <article className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold text-navy-brand">{o.number}</h2>
          <p className="text-xs text-slate-500 break-words">
            {title} · {new Date(o.createdAt).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
          </p>
        </div>
        <span className={`badge ${statusBadge[o.status]}`}>{t(`os.${o.status}`)}</span>
      </header>

      {o.status !== 'CANCELLED' && <Steps status={o.status} />}

      <ul className="divide-y divide-slate-100">
        {o.items.map((i, n) => (
          <li key={n} className="flex items-center gap-3 py-2.5">
            <ProductThumb src={i.image} alt="" className="w-14 h-12 rounded-lg shrink-0" />
            <div className="flex-1 min-w-0">
              {i.productId ? <Link to={`/product/${i.productId}`} className="text-sm font-medium text-slate-800 hover:text-blue-brand break-words">{i.name}</Link>
                : <span className="text-sm font-medium text-slate-800 break-words">{i.name}</span>}
              <p className="text-xs text-slate-500">{formatTaka(i.unitPrice)} × {i.quantity}</p>
            </div>
            <span className="text-sm font-semibold text-slate-800">{formatTaka(i.unitPrice * i.quantity)}</span>
          </li>
        ))}
      </ul>

      <div className="rounded-xl bg-bg-soft p-3.5 text-sm text-slate-600 break-words">
        <p className="font-semibold text-slate-800">{o.recipientName} · <a href={`tel:${o.phone}`} className="hover:text-blue-brand">{o.phone}</a></p>
        <p>{o.address}, {o.district}</p>
        {o.note && <p className="mt-1">{t('co.note')}: {o.note}</p>}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-slate-500">{t('cart.total')} <strong className="text-lg text-blue-brand">{formatTaka(o.total)}</strong></span>
          {o.status !== 'CANCELLED' && <PaymentBadge order={o} />}
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </footer>
    </article>
  );
}

function Steps({ status }: { status: OrderStatus }) {
  const { t } = useLang();
  const current = orderSteps.findIndex((s) => s === status);
  return (
    <ol className="grid grid-cols-4 gap-1.5">
      {orderSteps.map((s, i) => (
        <li key={s} aria-current={i === current ? 'step' : undefined}>
          <span className={`block h-1.5 rounded-full ${i <= current ? 'gradient-accent' : 'bg-slate-100'}`} />
          <span className={`mt-1 block text-[11px] sm:text-xs ${i <= current ? 'text-slate-700 font-medium' : 'text-slate-400'}`}>{t(`os.${s}`)}</span>
        </li>
      ))}
    </ol>
  );
}
