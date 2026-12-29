import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Inbox, Loader2 } from 'lucide-react';
import { Field, FormError, TextInput } from '../../components/FormField';
import RepairCard from '../../components/RepairCard';
import { repairerApi } from '../../api/repairs';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { useOpenRepairs } from '../../hooks/useRepairs';
import { formatTaka } from '../../types/product';
import type { Repair } from '../../types/repair';

export default function RepairRequestsPage() {
  const { t, tx } = useLang();
  const open = useOpenRepairs();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-navy-brand">{t('rr.requests')}</h1>
      {open.isLoading && <p className="py-16 text-center text-blue-brand"><Loader2 className="animate-spin inline" /></p>}
      {open.isError && (
        <>
          <FormError message={tx(`err.${errorInfo(open.error).code}`, t('err.SERVER_ERROR'))} />
          <button onClick={() => open.refetch()} className="btn-secondary">{t('mp.retry')}</button>
        </>
      )}
      {open.data?.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 py-16 px-4 text-center">
          <Inbox size={36} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-600">{t('rr.noRequests')}</p>
        </div>
      )}
      {open.data?.map((r) => <RepairCard key={r.id} repair={r}><QuoteForm repair={r} /></RepairCard>)}
    </div>
  );
}

function QuoteForm({ repair: r }: { repair: Repair }) {
  const { t, tx } = useLang();
  const qc = useQueryClient();
  const sent = r.quotes[0];
  const [editing, setEditing] = useState(!sent);
  const [form, setForm] = useState({ price: sent ? String(sent.price) : '', days: sent ? String(sent.days) : '', message: sent?.message ?? '' });
  const [errors, setErrors] = useState<{ price?: string; days?: string }>({});
  const send = useMutation({
    mutationFn: () => repairerApi.quote(r.id, { price: Number(form.price), days: Number(form.days), message: form.message.trim() || undefined }),
    onSuccess: () => setEditing(false),
    onSettled: () => qc.invalidateQueries({ queryKey: ['repairer'] }),
  });

  if (sent && !editing) {
    return (
      <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 flex flex-wrap items-center gap-x-3 gap-y-2">
        <CheckCircle2 size={17} /> <span>{t('rr.quoteSent')}: <strong>{formatTaka(sent.price)}</strong>, {sent.days} {t('rp.days')}</span>
        <button onClick={() => setEditing(true)} className="ml-auto font-semibold underline">{t('rr.change')}</button>
      </div>
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errors = {};
    if (!(Number(form.price) > 0)) next.price = t('val.price');
    if (!(Number(form.days) >= 1 && Number(form.days) <= 90)) next.days = t('rr.daysRange');
    setErrors(next);
    if (!next.price && !next.days) send.mutate();
  }
  const digits = (k: 'price' | 'days', max: number) => ({
    id: `${k}-${r.id}`,
    inputMode: 'numeric' as const,
    value: form[k],
    invalid: !!errors[k],
    onChange: (e: { target: { value: string } }) => {
      setForm({ ...form, [k]: e.target.value.replace(/\D/g, '').slice(0, max) });
      setErrors({ ...errors, [k]: undefined });
    },
  });
  const info = send.error && errorInfo(send.error);

  return (
    <form onSubmit={submit} noValidate className="border-t border-slate-100 pt-4 space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('rr.price')} htmlFor={`price-${r.id}`} error={errors.price}><TextInput {...digits('price', 7)} /></Field>
        <Field label={t('rr.days')} htmlFor={`days-${r.id}`} error={errors.days}><TextInput {...digits('days', 2)} /></Field>
      </div>
      <Field label={`${t('rr.message')} (${t('pf.optional')})`} htmlFor={`message-${r.id}`}>
        <TextInput id={`message-${r.id}`} maxLength={500} value={form.message} placeholder={t('rr.messagePh')} onChange={(e) => setForm({ ...form, message: e.target.value })} />
      </Field>
      <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />
      <button disabled={send.isPending} className="btn-primary disabled:opacity-50">{send.isPending && <Loader2 size={16} className="animate-spin" />} {t('rr.sendQuote')}</button>
    </form>
  );
}
