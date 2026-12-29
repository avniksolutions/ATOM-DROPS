import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Package } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { FormError } from '../../components/FormField';
import OrderCard from '../../components/OrderCard';
import { sellerOrderApi } from '../../api/orders';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { orderSteps, type Order, type OrderStatus } from '../../types/order';

const nextStep = { PENDING: 'CONFIRMED', CONFIRMED: 'SHIPPED', SHIPPED: 'DELIVERED' } as const;
const filters = ['', ...orderSteps, 'CANCELLED'] as const;

export default function SellerOrdersPage() {
  const { t, tx } = useLang();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<OrderStatus | ''>('');
  const [cancelling, setCancelling] = useState<Order | null>(null);
  const orders = useQuery({ queryKey: ['seller', 'orders'], queryFn: sellerOrderApi.list });
  const move = useMutation({
    mutationFn: ({ id, status }: { id: number; status: OrderStatus }) => sellerOrderApi.setStatus(id, status),
    onSettled: () => {
      setCancelling(null);
      return qc.invalidateQueries({ queryKey: ['seller'] });
    },
  });

  const all = orders.data ?? [];
  const list = all.filter((o) => !filter || o.status === filter);
  const failure = orders.error ?? move.error;
  const info = failure && errorInfo(failure);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-navy-brand">{t('sl.orders')}</h1>
      <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />
      {orders.isError && <button onClick={() => orders.refetch()} className="btn-secondary">{t('mp.retry')}</button>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm border ${filter === f ? 'bg-blue-brand border-blue-brand text-white font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-brand'}`}>
            {f ? t(`os.${f}`) : t('ord.all')} ({f ? all.filter((o) => o.status === f).length : all.length})
          </button>
        ))}
      </div>

      {orders.isLoading && <p className="py-16 text-center text-blue-brand"><Loader2 className="animate-spin inline" /></p>}
      {orders.data && list.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 py-16 px-4 text-center">
          <Package size={36} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-600">{t('ord.sellerEmpty')}</p>
        </div>
      )}
      {list.map((o) => {
        const next = o.status in nextStep ? nextStep[o.status as keyof typeof nextStep] : null;
        return (
          <OrderCard key={o.id} order={o} title={o.recipientName}>
            {(o.status === 'PENDING' || o.status === 'CONFIRMED') && (
              <button disabled={move.isPending} onClick={() => setCancelling(o)} className="btn-secondary !py-1.5 !text-red-600 !border-red-200 disabled:opacity-50">{t('ord.cancel')}</button>
            )}
            {next && (
              <button disabled={move.isPending} onClick={() => move.mutate({ id: o.id, status: next })} className="btn-primary !py-1.5 disabled:opacity-50">{t(`ord.do.${next}`)}</button>
            )}
          </OrderCard>
        );
      })}
      {cancelling && (
        <ConfirmDialog title={t('ord.cancelTitle')} body={`${cancelling.number}. ${t('ord.cancelDesc')}`} action={t('ord.cancel')}
          busy={move.isPending} onConfirm={() => move.mutate({ id: cancelling.id, status: 'CANCELLED' })} onClose={() => setCancelling(null)} />
      )}
    </div>
  );
}
