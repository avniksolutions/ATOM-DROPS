import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Clock, Plus, Wrench } from 'lucide-react';
import ConfirmDialog from '../../components/ConfirmDialog';
import { FormError } from '../../components/FormField';
import { FullPageSpinner } from '../../components/ProtectedRoute';
import RepairCard from '../../components/RepairCard';
import { repairApi } from '../../api/repairs';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { formatTaka } from '../../types/product';
import type { Repair } from '../../types/repair';

export default function RepairsPage() {
  const { t, tx } = useLang();
  const qc = useQueryClient();
  const passed = useLocation().state as { created?: boolean; photoError?: string } | null;
  const [cancelling, setCancelling] = useState<Repair | null>(null);
  const repairs = useQuery({ queryKey: ['repairs'], queryFn: repairApi.mine });
  const action = useMutation({
    mutationFn: (run: () => Promise<Repair>) => run(),
    onSettled: () => {
      setCancelling(null);
      return qc.invalidateQueries({ queryKey: ['repairs'] });
    },
  });

  if (repairs.isLoading) return <FullPageSpinner />;
  const failure = repairs.error ?? action.error;
  const info = failure && errorInfo(failure);

  return (
    <section className="max-w-3xl mx-auto px-4 py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-navy-brand">{t('rp.mine')}</h1>
        <Link to="/repairs/new" className="btn-primary"><Plus size={16} /> {t('repair.request')}</Link>
      </div>
      {passed?.created && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{t('rp.sent')}</p>}
      <FormError message={info ? tx(`err.${info.code}`, info.message) : passed?.photoError ?? null} />
      {repairs.isError && <button onClick={() => repairs.refetch()} className="btn-secondary">{t('mp.retry')}</button>}
      {repairs.data?.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 py-16 px-4 text-center">
          <Wrench size={38} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-600">{t('rp.empty')}</p>
        </div>
      )}
      {repairs.data?.map((r) => (
        <RepairCard key={r.id} repair={r}>
          {r.status === 'OPEN' && (
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-700">{t('rp.quotes')} ({r.quotes.length})</h3>
              {r.quotes.length === 0 && <p className="text-sm text-slate-500">{t('rp.waiting')}</p>}
              <ul className="space-y-3">
                {r.quotes.map((q) => (
                  <li key={q.id} className="rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-x-4 gap-y-3">
                    <div className="flex-1 min-w-[160px]">
                      <p className="font-semibold text-slate-800 break-words">{q.shopName} {q.shopDistrict && <span className="text-xs font-normal text-slate-500">{q.shopDistrict}</span>}</p>
                      {q.message && <p className="text-sm text-slate-600 break-words">{q.message}</p>}
                      <p className="mt-1 text-xs text-slate-500 inline-flex items-center gap-1"><Clock size={12} /> {q.days} {t('rp.days')}</p>
                    </div>
                    <span className="text-lg font-extrabold text-blue-brand">{formatTaka(q.price)}</span>
                    <button disabled={action.isPending} onClick={() => action.mutate(() => repairApi.accept(r.id, q.id, q.price))} className="btn-primary !py-2 disabled:opacity-50">{t('rp.accept')}</button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {(r.status === 'OPEN' || r.status === 'ACCEPTED') && (
            <div className="flex justify-end"><button onClick={() => setCancelling(r)} className="btn-secondary !py-1.5 !text-red-600 !border-red-200">{t('rp.cancel')}</button></div>
          )}
        </RepairCard>
      ))}
      {cancelling && (
        <ConfirmDialog title={t('rp.cancelTitle')} body={`${cancelling.device}. ${t('ord.cancelDesc')}`} action={t('rp.cancel')} keep={t('rp.keep')}
          busy={action.isPending} onConfirm={() => action.mutate(() => repairApi.cancel(cancelling.id))} onClose={() => setCancelling(null)} />
      )}
    </section>
  );
}
