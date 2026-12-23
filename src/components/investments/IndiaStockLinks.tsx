import { ArrowUpRight } from 'lucide-react';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { describeSymbol } from '@/lib/symbols';
import { indiaStockLinks } from '@/lib/indiaStockLinks';

// 44px targets; ink text with an underline that turns green on hover (green is not used for plain links).
const linkClass =
  'inline-flex min-h-11 min-w-11 items-center gap-1 whitespace-nowrap rounded-control px-1 text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors duration-micro hover:decoration-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export default function IndiaStockLinks({ symbol, isin, className = '' }: { symbol: string; isin?: string | null; className?: string }) {
  const links = indiaStockLinks(symbol, isin);
  if (!links) return null;
  return (
    <span className={`flex flex-wrap items-center gap-x-4 ${className}`}>
      <a className={linkClass} href={links.moneycontrol} target="_blank" rel="noopener noreferrer" aria-label={`${describeSymbol(symbol).ticker} on Moneycontrol (opens in a new tab)`}>
        Moneycontrol <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
      </a>
      {links.sensibull && (
        <a className={linkClass} href={links.sensibull} target="_blank" rel="noopener noreferrer" aria-label={`${describeSymbol(symbol).ticker} option chain on Sensibull, F&O stocks only (opens in a new tab)`}>
          Sensibull options <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </a>
      )}
    </span>
  );
}

/** The same links as menu items, for the holding menu below `lg`, where the row has no room for them. */
export function IndiaStockMenuItems({ symbol }: { symbol: string }) {
  const links = indiaStockLinks(symbol);
  if (!links) return null;
  return (
    <>
      {[['Moneycontrol', links.moneycontrol], ['Sensibull options', links.sensibull]].map(([label, href]) => href && (
        <DropdownMenuItem key={label} asChild className="min-h-11 lg:hidden">
          <a href={href} target="_blank" rel="noopener noreferrer">
            <ArrowUpRight className="mr-2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
            {label}<span className="sr-only"> (opens in a new tab)</span>
          </a>
        </DropdownMenuItem>
      ))}
    </>
  );
}
