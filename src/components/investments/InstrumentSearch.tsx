import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { searchInstruments } from '@/services/ai';
import { describeSymbol, manualSymbol } from '@/lib/symbols';
import { cn } from '@/lib/utils';
import type { Instrument } from '@/types';

interface InstrumentSearchProps {
  input: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string };
  /** The chosen holding, or an empty name when nothing is chosen yet. */
  selected: { name: string; symbol: string };
  onSelect: (instrument: Instrument) => void;
}

/** Find a stock, ETF or mutual fund by name, so nobody has to know an exchange code. */
export default function InstrumentSearch({ input, selected, onSelect }: InstrumentSearchProps) {
  // null means "not searching": the box then shows the chosen holding.
  const [text, setText] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const typed = (text ?? '').trim();

  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(typed), 400);
    return () => window.clearTimeout(timer);
  }, [typed]);

  const search = useQuery({
    queryKey: ['instrument-search', query.toLowerCase()],
    queryFn: () => searchInstruments(query),
    enabled: query.length >= 2,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });

  const ready = typed.length >= 2 && query === typed && !search.isFetching;
  const results = ready ? search.data ?? [] : [];
  // Fixed deposits, gold and unlisted shares have no public price, so they can still be typed in.
  const options: Instrument[] = ready && (search.isSuccess || search.isError)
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
        {typed.length >= 2 && !ready ? 'Searching' : ready ? `${results.length} matches` : ''}
      </p>
      {typed.length >= 2 && !ready && <p className="mt-2 text-sm text-muted-foreground" aria-hidden="true">Searching…</p>}
      {ready && search.isError && <p className="mt-2 text-sm text-muted-foreground">{search.error.message}</p>}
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
