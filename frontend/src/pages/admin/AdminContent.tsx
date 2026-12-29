import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Loader2, Search, Trash2 } from 'lucide-react';
import ActionBtn from './ActionBtn';
import ConfirmDialog from '../../components/ConfirmDialog';
import { api, errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { formatTaka, type Page } from '../../types/product';

export type ContentType = 'PRODUCTS' | 'ORDERS' | 'REPAIRS';

interface Row {
  id: number;
  title: string;
  shop: string | null;
  customer: string | null;
  detail: string | null;
  amount: number | null;
  status: string;
  hidden: boolean;
  createdAt: string;
}

const statusPrefix = { PRODUCTS: 'ps', ORDERS: 'os', REPAIRS: 'rs' } as const;

/** Every product, order or repair request on the platform, with hide and remove. */
export default function AdminContent({ type }: { type: ContentType }) {
  const { t, tx, lang } = useLang();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [hidden, setHidden] = useState('');
  const [page, setPage] = useState(0);
  const [removing, setRemoving] = useState<Row | null>(null);

  const params = { q: q.trim() || undefined, hidden: hidden || undefined, page };
  const rows = useQuery({
    queryKey: ['admin', 'content', type, params],
    queryFn: async () => (await api.get<Page<Row>>(`/admin/content/${type}`, { params })).data,
    placeholderData: keepPreviousData,
  });
  const change = useMutation({
    mutationFn: ({ row, action }: { row: Row; action: 'toggle' | 'remove' }) =>
      action === 'remove' ? api.delete(`/admin/content/${type}/${row.id}`) : api.patch(`/admin/content/${type}/${row.id}/hidden`, { hidden: !row.hidden }),
    onSettled: () => {
      setRemoving(null);
      qc.invalidateQueries({ queryKey: ['products'] });
      return qc.invalidateQueries({ queryKey: ['admin'] });
    },
  });

  const data = rows.data;
  // Removing the last row of the last page leaves an empty page behind.
  if (data && page > 0 && page >= data.totalPages) setPage(Math.max(data.totalPages - 1, 0));
  const failure = rows.error ?? change.error;
  const info = failure && errorInfo(failure);

  return (
    <div className="bg-white rounded-2xl border border-slate-100">
      <div className="flex flex-wrap items-center gap-2 p-4 border-b border-slate-100">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={t('ac.search')} aria-label={t('ac.search')} className="h-9 w-full rounded-lg border border-slate-200 pl-8 pr-3 text-sm outline-none focus:border-blue-brand" />
        </div>
        <select value={hidden} onChange={(e) => { setHidden(e.target.value); setPage(0); }} aria-label={t('admin.colStatus')} className="h-9 rounded-lg border border-slate-200 px-2 text-sm">
          <option value="">{t('ac.all')}</option>
          <option value="false">{t('ac.visible')}</option>
          <option value="true">{t('ac.hidden')}</option>
        </select>
        {data && <span className="ml-auto text-sm text-slate-500">{t('ac.total')}: {data.total}</span>}
      </div>
      {info && <p role="alert" className="mx-4 mt-4 text-sm text-red-600">{tx(`err.${info.code}`, info.message)}</p>}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-slate-500 uppercase tracking-wide">
            <tr>
              <th className="px-4 py-3 font-medium">{t('ac.item')}</th>
              <th className="px-4 py-3 font-medium">{t(type === 'PRODUCTS' ? 'ac.shop' : 'ac.people')}</th>
              <th className="px-4 py-3 font-medium">{t('ac.price')}</th>
              <th className="px-4 py-3 font-medium">{t('admin.colStatus')}</th>
              <th className="px-4 py-3 font-medium text-right">{t('admin.colActions')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.isLoading && <tr><td colSpan={5} className="py-12 text-center text-blue-brand"><Loader2 className="animate-spin inline" /></td></tr>}
            {data?.items.length === 0 && <tr><td colSpan={5} className="py-12 text-center text-slate-500">{t('ac.empty')}</td></tr>}
            {data?.items.map((r) => (
              <tr key={r.id} className={`border-t border-slate-100 ${r.hidden ? 'bg-slate-50' : ''}`}>
                <td className="px-4 py-3 max-w-[320px]">
                  <p className="font-semibold text-slate-800 truncate" title={r.title}>
                    {type === 'PRODUCTS' && !r.hidden && r.status === 'PUBLISHED' ? <a href={`/product/${r.id}`} target="_blank" rel="noreferrer" className="hover:text-blue-brand">{r.title}</a> : r.title}
                  </p>
                  <p className="text-xs text-slate-500 truncate" title={r.detail ?? ''}>{r.detail}</p>
                  <p className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                </td>
                <td className="px-4 py-3 text-slate-700">{r.customer && <p>{r.customer}</p>}<p className={r.customer ? 'text-xs text-slate-500' : ''}>{r.shop ?? '—'}</p></td>
                <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">{r.amount ? formatTaka(r.amount) : '—'}</td>
                <td className="px-4 py-3 whitespace-nowrap">
                  <span className="text-slate-700">{tx(`${statusPrefix[type]}.${r.status}`, r.status)}</span>
                  {r.hidden && <span className="badge badge-error ml-2"><EyeOff size={11} /> {t('ac.hidden')}</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <ActionBtn icon={r.hidden ? Eye : EyeOff} label={t(r.hidden ? 'ac.show' : 'ac.hide')} tone="blue" disabled={change.isPending} onClick={() => change.mutate({ row: r, action: 'toggle' })} />
                    <ActionBtn icon={Trash2} label={t('ac.remove')} tone="red" disabled={change.isPending} onClick={() => setRemoving(r)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 p-4 border-t border-slate-100 text-sm text-slate-600">
          <button disabled={page === 0} onClick={() => setPage(page - 1)} aria-label={t('mp.prev')} className="p-2 rounded-lg hover:bg-bg-soft disabled:opacity-30"><ChevronLeft size={17} /></button>
          {page + 1} / {data.totalPages}
          <button disabled={page + 1 >= data.totalPages} onClick={() => setPage(page + 1)} aria-label={t('mp.next')} className="p-2 rounded-lg hover:bg-bg-soft disabled:opacity-30"><ChevronRight size={17} /></button>
        </div>
      )}
      {removing && (
        <ConfirmDialog title={t('ac.removeTitle')} body={`${removing.title}. ${t(`ac.removeDesc.${type}`)}`} action={t('ac.remove')} keep={t('admin.cancel')}
          busy={change.isPending} onConfirm={() => change.mutate({ row: removing, action: 'remove' })} onClose={() => setRemoving(null)} />
      )}
    </div>
  );
}
