import type { ReactNode } from 'react';
import { Phone } from 'lucide-react';
import Steps from './Steps';
import { useLang } from '../contexts/LanguageContext';
import { formatTaka } from '../types/product';
import { repairSteps, type Repair, type RepairStatus } from '../types/repair';

const statusBadge: Record<RepairStatus, string> = {
  OPEN: 'badge-warning', ACCEPTED: 'badge-info', IN_REPAIR: 'badge-purple', READY: 'badge-info', COMPLETED: 'badge-success', CANCELLED: 'badge-error',
};

export function RepairBadge({ status }: { status: RepairStatus }) {
  const { t } = useLang();
  return <span className={`badge shrink-0 ${statusBadge[status]}`}>{t(`rs.${status}`)}</span>;
}

/** One repair, as both the customer and the repair shop see it. */
export default function RepairCard({ repair: r, children }: { repair: Repair; children?: ReactNode }) {
  const { t, lang } = useLang();
  const date = (iso: string) => new Date(iso).toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
  return (
    <article className="bg-white rounded-2xl border border-slate-100 p-5 space-y-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold text-navy-brand break-words">{r.device}</h2>
          <p className="text-xs text-slate-500 break-words">{r.number} · {t(`cat.${r.category}`)} · {r.district} · {date(r.createdAt)}</p>
          {r.requestedShop && <p className="text-xs text-slate-500 break-words">{t('rp.sentTo')}: {r.requestedShop}</p>}
        </div>
        <RepairBadge status={r.status} />
      </header>

      {r.status !== 'CANCELLED' && <Steps labels={repairSteps.map((s) => t(`rs.${s}`))} current={repairSteps.findIndex((s) => s === r.status)} />}

      <p className="text-sm text-slate-600 whitespace-pre-line break-words">{r.problem}</p>
      {r.images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {r.images.map((url, i) => (
            <a key={url} href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${r.device} ${i + 1}`} loading="lazy" className="w-20 h-16 rounded-lg object-cover border border-slate-100" /></a>
          ))}
        </div>
      )}

      {r.contact && (
        <div className="rounded-xl bg-bg-soft p-3.5 text-sm flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold text-slate-800 min-w-0 break-words">
            {r.contact.name}
            {r.contact.phone && <a href={`tel:${r.contact.phone}`} className="ml-3 inline-flex items-center gap-1 text-blue-brand"><Phone size={13} /> {r.contact.phone}</a>}
          </p>
          {r.price && <p className="text-slate-500">{t('rp.agreed')} <strong className="text-lg text-blue-brand">{formatTaka(r.price)}</strong></p>}
        </div>
      )}

      {r.events.length > 1 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium text-slate-600">{t('rp.history')}</summary>
          <ol className="mt-2 ml-1 border-l-2 border-slate-100 space-y-2">
            {r.events.map((e, i) => (
              <li key={i} className="pl-3">
                <p className="text-slate-800">{t(`rs.${e.status}`)} <span className="text-xs text-slate-500">{date(e.createdAt)}</span></p>
                {e.note && <p className="text-slate-600 break-words">{e.note}</p>}
              </li>
            ))}
          </ol>
        </details>
      )}
      {children}
    </article>
  );
}
