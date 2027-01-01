import { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { searchOwnLists, searchWeb } from '@/services/ai';
import { mergeInstruments } from '../../../supabase/functions/_shared/instruments';
import { describeSymbol, manualSymbol } from '@/lib/symbols';
import { cn } from '@/lib/utils';
import type { Instrument } from '@/types';

interface InstrumentSearchProps {
  input: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string };
  /** The chosen holding, or an empty name when nothing is chosen yet. */
  selected: { name: string; symbol: string };
  onSelect: (instrument: Instrument) => void;
}

const SEARCH_AFTER_MS = 200;

/**
 * Find a stock, ETF or mutual fund by name, so nobody has to know an exchange code.
 * Our own NSE, BSE and fund lists answer first; Yahoo's ETFs and foreign shares join when they arrive.
 * While a new search runs, the last matches stay on screen, and a search that is no longer needed is cancelled.
 */
export default function InstrumentSearch({ input, selected, onSelect }: InstrumentSearchProps) {
  // null means "not searching": the box then shows the chosen holding.
  const [text, setText] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const typed = (text ?? '').trim();

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(typed), SEARCH_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [typed]);

  const shared = {
    enabled: query.length >= 2,
    staleTime: 10 * 60 * 1000,
    retry: false,
    placeholderData: keepPreviousData,
  } as const;
  const own = useQuery({
    ...shared,
    queryKey: ['instrument-search', 'own', query.toLowerCase()],
    queryFn: ({ signal }) => searchOwnLists(query, signal),
  });
  const web = useQuery({
    ...shared,
    queryKey: ['instrument-search', 'web', query.toLowerCase()],
    queryFn: ({ signal }) => searchWeb(query, signal),
  });

  const searching = typed.length >= 2;
  const settled = searching && query === typed && !own.isFetching && !web.isFetching;
  const shown = searching && (own.data !== undefined || web.data !== undefined || (own.isError && web.isError));
  // Last search's matches stay up until new ones arrive, but one search's answer is never mixed into another's.
  const ownData = own.isPlaceholderData && !web.isPlaceholderData && web.data ? undefined : own.data;
  const webData = web.isPlaceholderData && !own.isPlaceholderData && own.data ? undefined : web.data;
  const lookingFurther = shown && query === typed && !own.isFetching && web.isFetching;
  const listed = shown ? mergeInstruments(ownData?.listed ?? [], webData ?? []) : [];
  // AMFI's list also holds each ETF (with its plan after the name); it is shown once, as the ETF traded on the exchange.
  const etfNames = listed.filter((item) => item.type === 'ETF').map((item) => item.name.toLowerCase());
  const sameAsEtf = (fund: Instrument) => etfNames.some((name) => fund.name.toLowerCase().startsWith(name));
  const results: Instrument[] = shown
    ? [...listed, ...(ownData?.funds ?? []).filter((fund) => !sameAsEtf(fund))]
    : [];
  const failed = settled && own.isError && web.isError;
  // Fixed deposits, gold and unlisted shares have no public price, so they can still be typed in.
  const options: Instrument[] = shown
    ? [...results, { symbol: manualSymbol(typed), name: typed, exchange: '', type: 'Added by hand' }]
    : [];
  const listId = `${input.id}-results`;
  const open = options.length > 0;

  const choose = (instrument: Instrument) => {
    onSelect(instrument);
    setText(null);
    setQuery('');
    setActive(0);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && text !== null) {
      setText(null);
    }
    if (!open) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(options[Math.min(active, options.length - 1)]);
    }
  };

  return (
    <div className="mt-1.5">
      <Input
        {...input}
        role="combobox"
        autoComplete="off"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open ? `${listId}-${Math.min(active, options.length - 1)}` : undefined}
        value={text ?? selected.name}
        onChange={(event) => { setText(event.target.value); setActive(0); }}
        onKeyDown={onKeyDown}
        // Typing without choosing changes nothing, so show what is really selected.
        onBlur={() => { if (selected.symbol) setText(null); }}
        placeholder="Type a name, e.g. Tata Consultancy or HDFC Flexi Cap"
      />
      <p role="status" className="sr-only">
        {searching && !settled ? 'Searching' : settled ? `${results.length} ${results.length === 1 ? 'match' : 'matches'}` : ''}
      </p>
      {searching && !shown && <p className="mt-2 text-sm text-muted-foreground" aria-hidden="true">Searching…</p>}
      {lookingFurther && <p className="mt-2 text-sm text-muted-foreground" aria-hidden="true">Still looking for ETFs and shares listed abroad…</p>}
      {failed && <p className="mt-2 text-sm text-muted-foreground">{web.error?.message ?? own.error?.message}</p>}
      <ul id={listId} role="listbox" aria-label="Matching stocks and funds" hidden={!open} className="mt-2 max-h-72 overflow-y-auto rounded-control border border-border bg-card">
        {options.map((option, index) => (
          <li
            key={option.symbol}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            ref={index === active ? (node) => node?.scrollIntoView({ block: 'nearest' }) : undefined}
            // Keeps focus in the box, so the list is still there when the click lands.
            onMouseDown={(event) => event.preventDefault()}
            onPointerMove={() => setActive(index)}
            onClick={() => choose(option)}
            className={cn('min-h-11 cursor-pointer border-b border-border px-3 py-2 text-sm last:border-b-0 active:bg-secondary', index === active && 'bg-accent')}
          >
            <span className="block break-words font-medium text-foreground">
              {option.type === 'Added by hand' ? `Add “${option.name}” by hand` : option.name}
            </span>
            <span className="block text-muted-foreground">
              {option.type === 'Added by hand'
                ? 'For anything not listed above. You enter and update its price.'
                : option.type === 'Mutual fund' ? 'Mutual fund' : [option.type, describeSymbol(option.symbol).ticker, describeSymbol(option.symbol).exchange ?? option.exchange].filter(Boolean).join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
