import { ArrowUpRight } from 'lucide-react';
import { indiaStockLinks } from '@/lib/indiaStockLinks';

const linkClass =
  'inline-flex min-h-10 items-center gap-1 rounded-sm text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

export default function IndiaStockLinks({ symbol, isin, className = '' }: { symbol: string; isin?: string | null; className?: string }) {
  const links = indiaStockLinks(symbol, isin);
  if (!links) return null;
  return (
    <span className={`flex flex-wrap items-center gap-x-3 ${className}`}>
      <a className={linkClass} href={links.moneycontrol} target="_blank" rel="noopener noreferrer" aria-label={`${symbol} on Moneycontrol (opens in a new tab)`}>
        Moneycontrol <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>
      {links.sensibull && (
        <a className={linkClass} href={links.sensibull} target="_blank" rel="noopener noreferrer" aria-label={`${symbol} option chain on Sensibull, F&O stocks only (opens in a new tab)`}>
          Sensibull options <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </span>
  );
}
