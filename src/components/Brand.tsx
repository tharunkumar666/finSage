type BrandProps = { inverse?: boolean; compact?: boolean };

export function BrandSymbol({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] ${inverse ? 'bg-[#d9f36b]' : 'bg-[#12243a]'}`} aria-hidden="true">
      <svg viewBox="0 0 32 32" className={`h-7 w-7 ${inverse ? 'text-[#12243a]' : 'text-[#d9f36b]'}`} fill="none">
        <path d="M8 23.5V9h13M8 16.25h10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M13 23.5h5.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <circle cx="23.5" cy="22" r="3" fill="currentColor" />
      </svg>
    </span>
  );
}

export default function Brand({ inverse = false, compact = false }: BrandProps) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandSymbol inverse={inverse} />
      {!compact && <span className={`font-display text-xl font-bold tracking-[-.04em] ${inverse ? 'text-white' : 'text-[#12243a] dark:text-white'}`}>FinSage</span>}
    </span>
  );
}
