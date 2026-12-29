import { Minus, Plus } from 'lucide-react';
import { useLang } from '../contexts/LanguageContext';

export default function QuantityPicker({ value, max, disabled, onChange }: { value: number; max: number; disabled?: boolean; onChange: (n: number) => void }) {
  const { t } = useLang();
  const button = 'w-10 h-full grid place-items-center text-slate-600 hover:text-blue-brand disabled:opacity-30';
  return (
    <div role="group" aria-label={t('cart.quantity')} className="inline-flex items-center h-12 rounded-[10px] border border-slate-200 bg-white shrink-0">
      <button type="button" className={button} disabled={disabled || value <= 1} onClick={() => onChange(Math.min(value - 1, Math.max(max, 1)))} aria-label={t('cart.less')}><Minus size={15} /></button>
      <span className="w-7 text-center text-sm font-semibold text-slate-800" aria-live="polite">{value}</span>
      <button type="button" className={button} disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label={t('cart.more')}><Plus size={15} /></button>
    </div>
  );
}
