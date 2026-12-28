import { useEffect, useMemo, useState } from 'react';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useToast } from '@/hooks/use-toast';
import { useAddTrade, useTrades, useUpdateTrade } from '@/hooks/useInvestments';
import { inr } from '@/components/investments/figures';
import { cleanNumberText } from '@/lib/numberText';
import { OversellError, replayTrades, trimUnits, type Trade, type TradeSide } from '@/lib/ledger';
import { indiaToday } from '@/lib/valueHistory';

export interface TradeTarget {
  id: string;
  name: string;
  current_price: number;
}

interface TradeDialogProps {
  holding: TradeTarget | null;
  /** The side to start on for a new trade. */
  side: TradeSide;
  /** A trade to change instead of adding a new one. */
  editing?: Trade | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type FieldKey = 'trade_date' | 'units' | 'price' | 'charges' | 'note';

const blank = (price?: number) => ({ trade_date: indiaToday(), units: '', price: price ? String(price) : '', charges: '', note: '' });

const TradeDialog = ({ holding, side: startSide, editing, open, onOpenChange }: TradeDialogProps) => {
  const { toast } = useToast();
  const { data: allTrades } = useTrades(open);
  const addTrade = useAddTrade();
  const updateTrade = useUpdateTrade();
  const [side, setSide] = useState<TradeSide>(startSide);
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editing) {
      setSide(editing.side);
      setForm({ trade_date: editing.trade_date, units: String(editing.units), price: String(editing.price), charges: editing.charges ? String(editing.charges) : '', note: editing.note ?? '' });
    } else {
      setSide(startSide);
      setForm(blank(holding?.current_price));
    }
  }, [open, editing, startSide, holding]);

  // This holding's other trades, to check a sale against what was held on its date.
  const others = useMemo(
    () => (allTrades ?? []).filter((t) => t.investment_id === holding?.id && t.id !== editing?.id),
    [allTrades, holding, editing],
  );
  const heldOn = (date: string) => {
    try { return replayTrades(others.filter((t) => t.trade_date <= date)).units; } catch { return 0; }
  };
  const heldNow = heldOn(indiaToday());

  const set = (key: FieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const save = async () => {
    if (!holding) return;
    const today = indiaToday();
    const units = Number(form.units);
    const price = Number(form.price);
    const charges = form.charges === '' ? 0 : Number(form.charges);
    const next: Partial<Record<FieldKey, string>> = {};
    if (!form.trade_date) next.trade_date = 'Enter the date of the trade';
    else if (form.trade_date > today) next.trade_date = 'The date cannot be in the future';
    if (!(units > 0)) next.units = 'Enter how many units, more than 0';
    if (!(price > 0)) next.price = 'Enter the price for one unit, more than ₹0';
    if (!(charges >= 0)) next.charges = 'Charges cannot be below ₹0';
    if (form.note.length > 200) next.note = 'Keep the note under 200 characters';

    if (!next.trade_date && !next.units) {
      const trial: Trade = { id: editing?.id ?? 'new', investment_id: holding.id, side, trade_date: form.trade_date, units, price: price || 1, charges, created_at: editing?.created_at ?? new Date().toISOString() };
      try { replayTrades([...others, trial]); }
      catch (error) {
        if (error instanceof OversellError) next.units = side === 'sell' && error.date === form.trade_date
          ? `You held ${trimUnits(error.held)} units on that date`
          : error.message;
      }
    }

    setErrors(next);
    const first = (['trade_date', 'units', 'price', 'charges', 'note'] as FieldKey[]).find((key) => next[key]);
    if (first) { document.getElementById(`trade-${first}`)?.focus(); return; }

    const input = { side, trade_date: form.trade_date, units, price, charges, note: form.note.trim() || null };
    try {
      if (editing) await updateTrade.mutateAsync({ id: editing.id, ...input });
      else await addTrade.mutateAsync({ investment_id: holding.id, ...input });
      onOpenChange(false);
      toast({
        title: editing ? 'Trade changed' : side === 'buy' ? 'Buy saved' : 'Sale saved',
        description: `${holding.name}: ${side === 'buy' ? 'bought' : 'sold'} ${trimUnits(units)} at ${inr(price)}.`,
      });
    } catch (error) {
      toast({ title: 'Not saved', description: error instanceof Error ? error.message : 'Check your connection and try again.', variant: 'destructive' });
    }
  };

  const field = (key: FieldKey, help?: string) => {
    const id = `trade-${key}`;
    const error = errors[key];
    return {
      input: { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : help ? `${id}-help` : undefined },
      message: error || !help
        ? <FieldError id={`${id}-error`} className="mt-1.5">{error}</FieldError>
        : <p id={`${id}-help`} className="mt-1.5 text-sm text-muted-foreground">{help}</p>,
    };
  };

  const units = Number(form.units) || 0;
  const price = Number(form.price) || 0;
  const charges = Number(form.charges) || 0;
  const total = side === 'buy' ? units * price + charges : units * price - charges;
  const busy = addTrade.isPending || updateTrade.isPending;
  const unitsHelp = side === 'sell' && !editing ? `You hold ${trimUnits(heldNow)} units now.` : undefined;

  const dateField = field('trade_date');
  const unitsField = field('units', unitsHelp);
  const priceField = field('price', 'Price for one unit, before charges.');
  const chargesField = field('charges', 'Brokerage, taxes and fees. Leave empty if none.');
  const noteField = field('note');
  const verb = side === 'buy' ? 'Buy' : 'Sell';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sections>
        <DialogHeader>
          <DialogTitle>{editing ? 'Change trade' : side === 'buy' ? 'Buy more' : 'Sell'}</DialogTitle>
          <DialogDescription>{holding?.name}</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-5">
          {editing && (
            <ToggleGroup type="single" variant="outline" value={side} onValueChange={(next) => next && setSide(next as TradeSide)} aria-label="Bought or sold" className="justify-start">
              <ToggleGroupItem value="buy">Bought</ToggleGroupItem>
              <ToggleGroupItem value="sell">Sold</ToggleGroupItem>
            </ToggleGroup>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="trade-trade_date">Date</Label>
              <Input {...dateField.input} className="mt-1.5 font-figure" type="date" max={indiaToday()} value={form.trade_date} onChange={(e) => set('trade_date', e.target.value)} />
              {dateField.message}
            </div>
            <div>
              <Label htmlFor="trade-units">Units</Label>
              <div className="mt-1.5 flex gap-2">
                <Input {...unitsField.input} className="font-figure" type="text" inputMode="decimal" autoComplete="off" value={form.units} onChange={(e) => set('units', cleanNumberText(e.target.value, true, 14))} placeholder="e.g., 5" />
                {side === 'sell' && !editing && heldNow > 0 && (
                  <Button type="button" variant="secondary" className="shrink-0" onClick={() => set('units', trimUnits(heldNow))}>Sell all</Button>
                )}
              </div>
              {unitsField.message}
            </div>
            <div>
              <Label htmlFor="trade-price">Price (₹)</Label>
              <Input {...priceField.input} className="mt-1.5 font-figure" type="text" inputMode="decimal" autoComplete="off" value={form.price} onChange={(e) => set('price', cleanNumberText(e.target.value, true, 14))} placeholder="e.g., 1650.50" />
              {priceField.message}
            </div>
            <div>
              <Label htmlFor="trade-charges">Charges (₹)</Label>
              <Input {...chargesField.input} className="mt-1.5 font-figure" type="text" inputMode="decimal" autoComplete="off" value={form.charges} onChange={(e) => set('charges', cleanNumberText(e.target.value, true, 12))} placeholder="Optional" />
              {chargesField.message}
            </div>
          </div>
          <div>
            <Label htmlFor="trade-note">Note</Label>
            <Input {...noteField.input} className="mt-1.5" maxLength={200} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Optional, e.g. SIP or bonus" />
            {noteField.message}
          </div>
          {units > 0 && price > 0 && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {side === 'buy' ? 'You pay' : 'You receive'} <span className="font-figure text-foreground">{inr(Math.max(0, total))}</span>
              {charges > 0 ? ', charges included.' : '.'}
            </p>
          )}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={() => void save()} loading={busy}>
            {busy ? 'Saving…' : editing ? 'Save trade' : `Save ${verb.toLowerCase()}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default TradeDialog;
