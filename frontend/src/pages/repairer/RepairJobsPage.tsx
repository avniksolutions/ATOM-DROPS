import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Wrench } from 'lucide-react';
import { Field, FormError } from '../../components/FormField';
import RepairCard from '../../components/RepairCard';
import TextArea from '../../components/TextArea';
import { repairerApi } from '../../api/repairs';
import { errorInfo } from '../../api/client';
import { useLang } from '../../contexts/LanguageContext';
import { useRepairJobs } from '../../hooks/useRepairs';
import { repairSteps, type Repair, type RepairStatus } from '../../types/repair';

const nextStep = { ACCEPTED: 'IN_REPAIR', IN_REPAIR: 'READY', READY: 'COMPLETED' } as const;
const filters = ['', ...repairSteps.slice(1), 'CANCELLED'] as ('' | RepairStatus)[];

export default function RepairJobsPage() {
  const { t, tx } = useLang();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<RepairStatus | ''>('');
  /** Finishing and cancelling both need a note, which goes into the repair history. */
  const [asking, setAsking] = useState<{ repair: Repair; status: 'READY' | 'CANCELLED' } | null>(null);
  const jobs = useRepairJobs();
  const move = useMutation({
    mutationFn: (v: { id: number; status: RepairStatus; note?: string }) => repairerApi.setStatus(v.id, v.status, v.note),
    onSettled: () => {
      setAsking(null);
      return qc.invalidateQueries({ queryKey: ['repairer'] });
    },
  });

  const all = jobs.data ?? [];
  const list = all.filter((r) => !filter || r.status === filter);
  const failure = jobs.error ?? move.error;
  const info = failure && errorInfo(failure);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-navy-brand">{t('rr.jobs')}</h1>
      <FormError message={info ? tx(`err.${info.code}`, info.message) : null} />
      {jobs.isError && <button onClick={() => jobs.refetch()} className="btn-secondary">{t('mp.retry')}</button>}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filters.map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm border ${filter === f ? 'bg-blue-brand border-blue-brand text-white font-semibold' : 'bg-white border-slate-200 text-slate-600 hover:border-blue-brand'}`}>
            {f ? t(`rs.${f}`) : t('ord.all')} ({f ? all.filter((r) => r.status === f).length : all.length})
          </button>
        ))}
      </div>
      {jobs.isLoading && <p className="py-16 text-center text-blue-brand"><Loader2 className="animate-spin inline" /></p>}
      {jobs.data && list.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 py-16 px-4 text-center">
          <Wrench size={36} className="mx-auto text-slate-300" />
          <p className="mt-3 text-slate-600">{t('rr.noJobs')}</p>
        </div>
      )}
      {list.map((r) => {
        const next = r.status in nextStep ? nextStep[r.status as keyof typeof nextStep] : null;
        return (
          <RepairCard key={r.id} repair={r}>
            {next && (
              <div className="flex flex-wrap justify-end gap-2">
                {r.status !== 'READY' && <button disabled={move.isPending} onClick={() => setAsking({ repair: r, status: 'CANCELLED' })} className="btn-secondary !py-1.5 !text-red-600 !border-red-200 disabled:opacity-50">{t('rr.cancelJob')}</button>}
                <button disabled={move.isPending} onClick={() => (next === 'READY' ? setAsking({ repair: r, status: next }) : move.mutate({ id: r.id, status: next }))} className="btn-primary !py-1.5 disabled:opacity-50">{t(`rr.do.${next}`)}</button>
              </div>
            )}
          </RepairCard>
        );
      })}
      {asking && (
        <NoteDialog key={asking.repair.id} asking={asking} busy={move.isPending} onClose={() => setAsking(null)}
          onSave={(note) => move.mutate({ id: asking.repair.id, status: asking.status, note })} />
      )}
    </div>
  );
}

function NoteDialog({ asking, busy, onSave, onClose }: { asking: { repair: Repair; status: 'READY' | 'CANCELLED' }; busy: boolean; onSave: (note: string) => void; onClose: () => void }) {
  const { t } = useLang();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const cancel = asking.status === 'CANCELLED';
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center px-4" role="dialog" aria-modal="true" aria-labelledby="note-title">
      <form
        onSubmit={(e) => { e.preventDefault(); if (note.trim()) onSave(note.trim()); else setError(t('val.required')); }}
        className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl"
      >
        <h2 id="note-title" className="text-lg font-bold text-navy-brand break-words">{t(cancel ? 'rr.cancelTitle' : 'rr.readyTitle')}</h2>
        <Field label={t(cancel ? 'rr.cancelNote' : 'rr.readyNote')} htmlFor="repair-note" error={error} hint={t('rr.noteHint')}>
          <TextArea id="repair-note" autoFocus rows={3} maxLength={500} value={note} invalid={!!error} onChange={(e) => { setNote(e.target.value); setError(''); }} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-secondary">{t('rr.back')}</button>
          <button disabled={busy} className={cancel ? 'rounded-[10px] bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50' : 'btn-primary disabled:opacity-50'}>{t(cancel ? 'rr.cancelJob' : 'rr.do.READY')}</button>
        </div>
      </form>
    </div>
  );
}
