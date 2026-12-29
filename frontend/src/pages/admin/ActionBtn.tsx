import type { LucideIcon } from 'lucide-react';

export default function ActionBtn({ icon: Icon, label, tone, onClick, disabled }: { icon: LucideIcon; label: string; tone: 'green' | 'red' | 'blue'; onClick: () => void; disabled?: boolean }) {
  const tones = {
    green: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
    red: 'bg-red-50 text-red-600 hover:bg-red-100',
    blue: 'bg-blue-50 text-blue-brand hover:bg-blue-100',
  };
  return (
    <button onClick={onClick} disabled={disabled} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${tones[tone]}`}>
      <Icon size={14} /> {label}
    </button>
  );
}
