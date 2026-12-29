import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { FormError } from '../../components/FormField';
import OrderCard from '../../components/OrderCard';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import { orderApi } from '../../api/orders';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import type { Order } from '../../types/order';

export default function OrdersPage() {
  const { t, tx } = useLang();
  const qc = useQueryClient();
  const [cancelling, setCancelling] = useState<Order | null>(null);
  const orders = useQuery({ queryKey: ['orders'], queryFn: orderApi.mine });
  const cancel = useMutation({
    mutationFn: orderApi.cancel,
    onSettled: () => {
      setCancelling(null);
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['products'] });
    },
  });

  if (orders.isLoading) return <FullPageSpinner />;
  const failure = orders.error ?? cancel.error;
  const info = failure && errorInfo(failure);

  return (
    <section className="max-w-3xl mx-auto px-4 py-8 space-y-5">
      <h1 className="text-2xl font-extrabold text-navy-brand">{t('ord.mine')}</h1>
      <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />
      {orders.isError && <button onClick={() => orders.refetch()} className="btn-secondary">{t('mp.retry')}</button>}
      {orders.data?.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 py-16 px-4 text-center">
          <Package size={38} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-600">{t('ord.empty')}</p>
          <Link to="/marketplace" className="btn-primary mt-5">{t('status.browse')}</Link>
        </div>
      )}
      {orders.data?.map((o) => (
        <OrderCard key={o.id} order={o} title={o.shopName}>
          {o.status === 'PENDING' && <button onClick={() => setCancelling(o)} className="btn-secondary !py-1.5 !text-red-600 !border-red-200">{t('ord.cancel')}</button>}
        </OrderCard>
      ))}
      {cancelling && (
        <ConfirmDialog title={t('ord.cancelTitle')} body={`${cancelling.number}. ${t('ord.cancelDesc')}`} action={t('ord.cancel')}
          busy={cancel.isPending} onConfirm={() => cancel.mutate(cancelling.id)} onClose={() => setCancelling(null)} />
      )}
    </section>
  );
}
