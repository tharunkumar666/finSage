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
  shares: z.number().positive('Shares must be greater than 0'),
  currentPrice: z.number().positive('Price must be greater than 0'),
  // 0 or blank means "not entered", so the current price is used instead.
  purchasePrice: z.preprocess((v) => (typeof v === 'number' && v > 0 ? v : v === 0 || v === '' || v == null || Number.isNaN(v) ? undefined : v), z.number().positive('Purchase price must be greater than 0').optional()),
  purchaseDate: z.string().optional()
});

type FieldKey = 'name' | 'symbol' | 'shares' | 'currentPrice' | 'purchasePrice' | 'purchaseDate';
// Schema keys mapped to the input ids they describe; order is the visual order, so the first error gets focus.
const fieldIds: Record<FieldKey, string> = { name: 'edit-name', symbol: 'edit-symbol', shares: 'edit-shares', currentPrice: 'edit-price', purchasePrice: 'edit-purchasePrice', purchaseDate: 'edit-purchaseDate' };
const fieldOrder: FieldKey[] = ['name', 'symbol', 'shares', 'currentPrice', 'purchasePrice', 'purchaseDate'];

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
        shares: editing.shares,
        currentPrice: editing.current_price,
        purchasePrice: editing.purchase_price ?? undefined,
        purchaseDate: editing.purchase_date ?? undefined
      });
      await updateMutation.mutateAsync({
        id: editing.id,
        name: validatedData.name,
        symbol: validatedData.symbol,
        shares: validatedData.shares,
        current_price: validatedData.currentPrice,
        purchase_price: validatedData.purchasePrice,
        purchase_date: validatedData.purchaseDate,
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
  const sharesField = field('shares');
  const priceField = field('currentPrice', 'Stocks and funds update by themselves at 12:00 and 00:00 IST.');
  const purchasePriceField = field('purchasePrice');
  const purchaseDateField = field('purchaseDate');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sections onEscapeKeyDown={keepDialogForList}>
        <DialogHeader>
          <DialogTitle>Edit investment</DialogTitle>
          <DialogDescription>Update the details of your investment.</DialogDescription>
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
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="edit-shares">Shares or units</Label>
                <Input {...sharesField.input} className="mt-1.5 font-figure" type="number" inputMode="decimal" min="0.001" step="0.001" value={editing.shares || ''} onChange={(e) => { clearError('shares'); setEditing({ ...editing, shares: parseFloat(e.target.value) || 0 }); }} placeholder="e.g., 10" />
                {sharesField.message}
              </div>
              <div>
                <Label htmlFor="edit-price">Current price (₹)</Label>
                <Input {...priceField.input} className="mt-1.5 font-figure" type="number" inputMode="decimal" min="0.01" step="0.01" value={editing.current_price || ''} onChange={(e) => { clearError('currentPrice'); setEditing({ ...editing, current_price: parseFloat(e.target.value) || 0 }); }} placeholder="e.g., 2845.50" />
                {priceField.message}
              </div>
              <div>
                <Label htmlFor="edit-purchasePrice">Purchase price (₹)</Label>
                <Input {...purchasePriceField.input} className="mt-1.5 font-figure" type="number" inputMode="decimal" min="0.01" step="0.01" value={editing.purchase_price || ''} onChange={(e) => { clearError('purchasePrice'); setEditing({ ...editing, purchase_price: parseFloat(e.target.value) || 0 }); }} placeholder="e.g., 2600.00" />
                {purchasePriceField.message}
              </div>
              <div>
                <Label htmlFor="edit-purchaseDate">Purchase date</Label>
                <Input {...purchaseDateField.input} className="mt-1.5 font-figure" type="date" value={editing.purchase_date || ''} onChange={(e) => { clearError('purchaseDate'); setEditing({ ...editing, purchase_date: e.target.value }); }} />
                {purchaseDateField.message}
              </div>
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
