// Temporary vector logo based on the ATOM DROPS mark (drop + box + cycle).
// Replace with the original logo file when available.
export default function Logo({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="30" height="34" viewBox="0 0 30 34" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ad-drop" x1="0" y1="0" x2="30" y2="34" gradientUnits="userSpaceOnUse">
            <stop stopColor="#00C6D7" />
            <stop offset="1" stopColor="#1A5EB8" />
          </linearGradient>
        </defs>
        <path d="M15 1C15 1 3 14.5 3 22a12 12 0 0 0 24 0C27 14.5 15 1 15 1Z" fill="url(#ad-drop)" />
        <path d="M10 20.5 15 18l5 2.5v5L15 28l-5-2.5v-5Z" fill="#fff" fillOpacity=".95" />
        <path d="M10 20.5 15 23l5-2.5M15 23v5" stroke="#1A5EB8" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span className={`font-extrabold tracking-tight text-[1.05rem] ${light ? 'text-white' : 'text-navy-brand'}`}>
        ATOM <span className={light ? 'text-cyan-brand' : 'gradient-text'}>DROPS</span>
      </span>
    </span>
  );
}
