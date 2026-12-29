/** Progress bar with one labelled part per step. */
export default function Steps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
      {labels.map((label, i) => (
        <li key={i} aria-current={i === current ? 'step' : undefined}>
          <span className={`block h-1.5 rounded-full ${i <= current ? 'gradient-accent' : 'bg-slate-100'}`} />
          <span className={`mt-1 block text-[11px] leading-tight sm:text-xs ${i <= current ? 'text-slate-700 font-medium' : 'text-slate-400'}`}>{label}</span>
        </li>
      ))}
    </ol>
  );
}
