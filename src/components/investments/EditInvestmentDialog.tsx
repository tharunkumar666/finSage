import { useState, useEffect } from 'react';
import InstrumentSearch from './InstrumentSearch';
import { keepDialogForList } from './keepDialogForList';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { useUpdateInvestment } from '@/hooks/useInvestments';
import { getInstrumentQuote } from '@/services/ai';
import { symbolLine } from '@/lib/symbols';
import type { Instrument, InvestmentWithMetrics } from '@/types';

const investmentSchema = z.object({
  name: z.string().trim().min(1, 'Investment name is required').max(100, 'Name must be less than 100 characters'),
  symbol: z.string().trim().min(1, 'Choose a stock or fund from the list').max(20, 'Symbol must be 20 characters or fewer'),
  currentPrice: z.number().positive('Price must be greater than 0'),
  // 0 or blank means "not entered", so the current price is used instead.
});

type FieldKey = 'name' | 'symbol' | 'currentPrice';
// Schema keys mapped to the input ids they describe; order is the visual order, so the first error gets focus.
const fieldIds: Record<FieldKey, string> = { name: 'edit-name', symbol: 'edit-symbol', currentPrice: 'edit-price' };
const fieldOrder: FieldKey[] = ['name', 'symbol', 'currentPrice'];

interface EditInvestmentDialogProps {
  investment: InvestmentWithMetrics | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const EditInvestmentDialog = ({ investment, open, onOpenChange, onSuccess }: EditInvestmentDialogProps) => {
  const { toast } = useToast();
  const updateMutation = useUpdateInvestment();
  const [editing, setEditing] = useState<InvestmentWithMetrics | null>(null);

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});

  useEffect(() => {
    setEditing(investment);
    setFieldErrors({});
  }, [investment]);

  // Reopening the same row starts without old field errors.
  useEffect(() => {
    if (open) setFieldErrors({});
  }, [open]);

  const clearError = (key: FieldKey) => setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const chooseInstrument = async (instrument: Instrument) => {
    clearError('symbol');
    clearError('name');
    setEditing((prev) => prev && { ...prev, symbol: instrument.symbol, name: instrument.name });
    if (instrument.symbol.startsWith('OWN:')) return;
    try {
      const quote = await getInstrumentQuote(instrument.symbol);
      // Ignore a slow answer for a choice that has since changed.
      setEditing((prev) => prev?.symbol === instrument.symbol ? { ...prev, current_price: quote.currentPrice } : prev);
    } catch (error) {
      toast({ title: 'Price not found', description: error instanceof Error ? error.message : 'Enter the price yourself, or try again.', variant: 'destructive' });
    }
  };

  const updateInvestmentHandler = async () => {
    if (!editing) return;
    try {
      const validatedData = investmentSchema.parse({
        name: editing.name,
        symbol: editing.symbol,
        currentPrice: editing.current_price,
      });
      await updateMutation.mutateAsync({
        id: editing.id,
        name: validatedData.name,
        symbol: validatedData.symbol,
        current_price: validatedData.currentPrice,
      });
      onOpenChange(false);
      onSuccess();
      toast({ title: 'Investment updated', description: 'Your investment has been successfully updated.' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        const next: Partial<Record<FieldKey, string>> = {};
        for (const issue of error.issues) {
          const key = issue.path[0] as FieldKey;
          if (key in fieldIds && !next[key]) next[key] = issue.message;
        }
        setFieldErrors(next);
        const first = fieldOrder.find((key) => next[key]);
        if (first) document.getElementById(fieldIds[first])?.focus();
      } else {
        toast({ title: 'Error', description: 'Failed to update investment', variant: 'destructive' });
      }
    }
  };

  const field = (key: FieldKey, help?: string) => {
    const id = fieldIds[key];
    const error = fieldErrors[key];
    return {
      input: { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : help ? `${id}-help` : undefined },
      message: error || !help
        ? <FieldError id={`${id}-error`} className="mt-1.5">{error}</FieldError>
        : <p id={`${id}-help`} className="mt-1.5 text-sm text-muted-foreground">{help}</p>,
    };
  };
  const nameField = field('name');
  const symbolField = field('symbol', editing ? `Tracking ${symbolLine(editing.symbol)}. Type a name to change it.` : undefined);
  const priceField = field('currentPrice', 'Stocks and funds update by themselves at 12:00 and 00:00 IST.');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sections onEscapeKeyDown={keepDialogForList}>
        <DialogHeader>
          <DialogTitle>Edit investment</DialogTitle>
          <DialogDescription>Change its name, what it tracks, or its price. Units and buy price change through Buy more, Sell and Trades.</DialogDescription>
        </DialogHeader>
        {editing && (
          <>
          <DialogBody className="space-y-5">
            <div>
              <Label htmlFor="edit-name">Name in your portfolio</Label>
              <Input {...nameField.input} className="mt-1.5" value={editing.name} onChange={(e) => { clearError('name'); setEditing({ ...editing, name: e.target.value }); }} placeholder="e.g., Reliance Industries" />
              {nameField.message}
            </div>
            <div>
              <Label htmlFor="edit-symbol">Stock or mutual fund</Label>
              <InstrumentSearch key={editing.id} input={symbolField.input} selected={editing} onSelect={(instrument) => void chooseInstrument(instrument)} />
              {symbolField.message}
            </div>
            <div>
              <Label htmlFor="edit-price">Current price (₹)</Label>
              <Input {...priceField.input} className="mt-1.5 font-figure sm:max-w-60" type="number" inputMode="decimal" min="0.01" step="0.01" value={editing.current_price || ''} onChange={(e) => { clearError('currentPrice'); setEditing({ ...editing, current_price: parseFloat(e.target.value) || 0 }); }} placeholder="e.g., 2845.50" />
              {priceField.message}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="button" onClick={updateInvestmentHandler} loading={updateMutation.isPending}>
              {updateMutation.isPending ? 'Updating…' : 'Update investment'}
            </Button>
          </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EditInvestmentDialog;
