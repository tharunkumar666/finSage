type BrandProps = { inverse?: boolean; compact?: boolean };

// The mark: an F and a dot, mint on green-black ink. On the ink band (inverse) and at night the tile turns mint and the mark ink, so it never sinks into the page.
export function BrandSymbol({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-input)] ${inverse ? 'bg-[var(--color-field-accent)]' : 'bg-[var(--color-field)] dark:bg-[var(--color-field-accent)]'}`} aria-hidden="true">
      <svg viewBox="0 0 32 32" className={`h-7 w-7 ${inverse ? 'text-[var(--color-field)]' : 'text-[var(--color-field-accent)] dark:text-[var(--color-field)]'}`} fill="none">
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
      {!compact && <span className={`font-display text-[1.375rem] font-bold leading-none tracking-[-0.035em] ${inverse ? 'text-[var(--color-field-ink)]' : 'text-foreground'}`}>FinSage</span>}
    </span>
  );
}
