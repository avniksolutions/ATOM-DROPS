import { useLang } from '../contexts/LanguageContext';

interface Props { title: string; body: string; action: string; busy: boolean; keep?: string; onConfirm: () => void; onClose: () => void }

export default function ConfirmDialog({ title, body, action, busy, keep, onConfirm, onClose }: Props) {
  const { t } = useLang();
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 grid place-items-center px-4" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
      <div className="bg-white rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-2xl">
        <h2 id="confirm-title" className="text-lg font-bold text-navy-brand">{title}</h2>
        <p className="text-sm text-slate-600 break-words">{body}</p>
        <div className="flex justify-end gap-2">
          <button autoFocus onClick={onClose} className="btn-secondary">{keep ?? t('ord.keep')}</button>
          <button disabled={busy} onClick={onConfirm} className="rounded-[10px] bg-red-600 hover:bg-red-700 text-white px-4 py-2 text-sm font-semibold disabled:opacity-50">{action}</button>
        </div>
      </div>
    </div>
  );
}
