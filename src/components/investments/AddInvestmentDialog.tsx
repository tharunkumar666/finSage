import IndiaStockLinks from './IndiaStockLinks';
import InstrumentSearch from './InstrumentSearch';
import { keepDialogForList } from './keepDialogForList';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, RefreshCw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { DeltaPill } from '@/components/ui/delta-pill';
import { FieldError } from '@/components/ui/field-error';
import { AIDisclosure } from '@/components/ui/ai-disclosure';
import { useCreateInvestment } from '@/hooks/useInvestments';
import { plainTradeError, validUnits } from '@/lib/ledger';
import { indiaToday } from '@/lib/valueHistory';
import { getInstrumentQuote, getStockInsights } from '@/services/ai';
import type { Instrument, InstrumentQuote, StockInsightsResponse } from '@/types';

/* Hallmark · dropped onBlur={(e) => validateAndFetchStockData(e.target.value)}, onClick={() => validateAndFetchStockData(newInvestment.symbol)} · the typed exchange code became a search by name; choosing a result, or the same button, loads the price */
/* Hallmark · dropped Google Finance ${stockInsights.symbol} · same link, now searching by company name */

type Quote = InstrumentQuote & Partial<Pick<StockInsightsResponse, 'insights' | 'canInvest' | 'affordableShares'>>;

const investmentSchema = z.object({
  name: z.string().trim().min(1, 'Investment name is required').max(100, 'Name must be less than 100 characters'),
  symbol: z.string().trim().min(1, 'Choose a stock or fund from the list').max(20, 'Symbol must be 20 characters or fewer'),
  shares: z.number().positive('Shares must be greater than 0').refine(validUnits, 'Units must be at least 0.000001, with no more than 6 decimal places'),
  currentPrice: z.number().positive('Price must be greater than 0'),
  // 0 or blank means "not entered", so the current price is used instead.
  purchasePrice: z.preprocess((v) => (typeof v === 'number' && v > 0 ? v : v === 0 || v === '' || v == null || Number.isNaN(v) ? undefined : v), z.number().positive('Purchase price must be greater than 0').optional()),
  purchaseDate: z.string().optional()
    .refine((d) => !d || d <= indiaToday(), 'The purchase date cannot be in the future')
    .refine((d) => !d || d >= '1950-01-01', 'The purchase date must be in 1950 or later')
});

type FieldKey = 'name' | 'symbol' | 'shares' | 'currentPrice' | 'purchasePrice' | 'purchaseDate';
// Schema keys mapped to the input ids they describe; order is the visual order, so the first error gets focus.
const fieldIds: Record<FieldKey, string> = { name: 'name', symbol: 'symbol', shares: 'shares', currentPrice: 'price', purchasePrice: 'purchasePrice', purchaseDate: 'purchaseDate' };
const fieldOrder: FieldKey[] = ['symbol', 'name', 'shares', 'currentPrice', 'purchasePrice', 'purchaseDate'];

// Ink link, underline turns green on hover; 44px target.
const inkLink = 'inline-flex min-h-11 items-center gap-1 rounded-control text-sm font-medium text-foreground underline decoration-border underline-offset-4 transition-colors duration-micro hover:decoration-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

interface AddInvestmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

const AddInvestmentDialog = ({ open, onOpenChange, onSuccess }: AddInvestmentDialogProps) => {
  const { toast } = useToast();
  const createMutation = useCreateInvestment();
  const [stockInsights, setStockInsights] = useState<Quote | null>(null);
  const [isValidatingStock, setIsValidatingStock] = useState(false);
  const [isFetchingInsights, setIsFetchingInsights] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [newInvestment, setNewInvestment] = useState({
    name: '',
    symbol: '',
    shares: 0,
    currentPrice: 0,
    purchasePrice: 0,
    purchaseDate: indiaToday()
  });

  // A closed dialog forgets its old field errors.
  useEffect(() => {
    if (!open) setFieldErrors({});
  }, [open]);

  const clearError = (key: FieldKey) => setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  // The latest choice wins if two lookups overlap.
  const latestSymbol = useRef('');

  const loadQuote = async (symbol: string) => {
    latestSymbol.current = symbol;
    setStockInsights(null);
    if (!symbol || symbol.startsWith('OWN:')) return;
    setIsValidatingStock(true);
    try {
      const data = await getInstrumentQuote(symbol);
      if (latestSymbol.current !== symbol) return;
      setStockInsights(data);
      setNewInvestment(prev => ({ ...prev, currentPrice: data.currentPrice, purchasePrice: data.currentPrice }));
    } catch (error) {
      if (latestSymbol.current !== symbol) return;
      console.error('Error loading price:', error);
      toast({ title: 'Price not found', description: error instanceof Error ? error.message : 'Enter the price yourself, or try again.', variant: 'destructive' });
    } finally {
      if (latestSymbol.current === symbol) setIsValidatingStock(false);
    }
  };

  const chooseInstrument = (instrument: Instrument) => {
    clearError('symbol');
    clearError('name');
    clearError('currentPrice');
    setNewInvestment(prev => ({ ...prev, symbol: instrument.symbol, name: instrument.name, currentPrice: 0, purchasePrice: 0 }));
    void loadQuote(instrument.symbol);
  };

  const fetchStockInsights = async (symbol: string) => {
    setIsFetchingInsights(true);
    try {
      const data = await getStockInsights({ symbol: symbol.trim().toUpperCase(), action: 'all', userBudget: newInvestment.shares * newInvestment.currentPrice });
      setStockInsights(data);
    } catch (error) {
      console.error('Error fetching insights:', error);
      toast({ title: 'Insights unavailable', description: error instanceof Error ? error.message : 'Please try again later.', variant: 'destructive' });
    } finally {
      setIsFetchingInsights(false);
    }
  };

  const addInvestment = async () => {
    try {
      const validatedData = investmentSchema.parse(newInvestment);
      await createMutation.mutateAsync({
        name: validatedData.name,
        symbol: validatedData.symbol,
        shares: validatedData.shares,
        current_price: validatedData.currentPrice,
        purchase_price: validatedData.purchasePrice || validatedData.currentPrice,
        purchase_date: validatedData.purchaseDate || indiaToday(),
      });
      setNewInvestment({ name: '', symbol: '', shares: 0, currentPrice: 0, purchasePrice: 0, purchaseDate: indiaToday() });
      setStockInsights(null);
      setFieldErrors({});
      onOpenChange(false);
      onSuccess();
      toast({ title: 'Investment added', description: 'Your investment has been successfully added to your portfolio.' });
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
        toast({ title: 'Investment not added', description: plainTradeError(error instanceof Error ? error.message : ''), variant: 'destructive' });
      }
    }
  };

  const field = (key: FieldKey, help?: string) => {
    const id = fieldIds[key];
    const error = fieldErrors[key];
    return {
      input: { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? `${id}-error` : help ? `${id}-help` : undefined },
      message: error ? <FieldError id={`${id}-error`} className="mt-1.5">{error}</FieldError> : help ? <p id={`${id}-help`} className="mt-1.5 text-sm text-muted-foreground">{help}</p> : null,
    };
  };
  const nameField = field('name');
  const symbolField = field('symbol', 'Stocks from India and abroad, ETFs and Indian mutual funds. Prices are shown in ₹.');
  const sharesField = field('shares');
  const priceField = field('currentPrice', 'Stocks and funds update by themselves at 12:00 and 00:00 IST.');
  const purchasePriceField = field('purchasePrice');
  const purchaseDateField = field('purchaseDate');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sections onEscapeKeyDown={keepDialogForList}>
        <DialogHeader>
          <DialogTitle>Add new investment</DialogTitle>
          <DialogDescription>Enter the details of your new investment.</DialogDescription>
        </DialogHeader>
        <DialogBody className="space-y-5">
          <div>
            <Label htmlFor="symbol">Stock or mutual fund</Label>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <InstrumentSearch input={symbolField.input} selected={newInvestment} onSelect={chooseInstrument} />
              </div>
              <Button type="button" variant="outline" size="icon" aria-label="Get the latest price again" onClick={() => void loadQuote(newInvestment.symbol)} disabled={isValidatingStock || !newInvestment.symbol} className="mt-1.5 shrink-0">
                <RefreshCw className={cn('h-4 w-4', isValidatingStock && 'motion-safe:animate-spin')} aria-hidden="true" />
              </Button>
            </div>
            {symbolField.message}
          </div>
          <div>
            <Label htmlFor="name">Name in your portfolio</Label>
            <Input {...nameField.input} className="mt-1.5" value={newInvestment.name} onChange={(e) => { clearError('name'); setNewInvestment({ ...newInvestment, name: e.target.value }); }} />
            {nameField.message}
          </div>

          {stockInsights && (
            <div className="rounded-card border border-border bg-secondary px-4 py-4 text-sm text-foreground">
              <p className="font-medium text-foreground">{stockInsights.name}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-muted-foreground">Current: <span className="font-figure text-sm text-foreground">₹{stockInsights.currentPrice.toLocaleString('en-IN')}</span></span>
                {stockInsights.priceChangePercent !== null && <DeltaPill value={stockInsights.priceChangePercent} format="percent" />}
                {stockInsights.quotedCurrency && stockInsights.quotedCurrency !== 'INR' && stockInsights.quotedPrice !== undefined && (
                  <span className="text-muted-foreground">Quoted at <span className="font-figure text-sm">{stockInsights.quotedPrice.toLocaleString('en-IN')} {stockInsights.quotedCurrency}</span></span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{stockInsights.asOf ? `Fund price (NAV) from AMFI for ${stockInsights.asOf}.` : 'Indicative quote from Yahoo Finance. Confirm the latest price before acting.'}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-4">
                <a
                  className={inkLink}
                  href={`https://www.google.com/search?q=${encodeURIComponent(`Google Finance ${stockInsights.name}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Check this price on Google <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
                <IndiaStockLinks symbol={stockInsights.symbol} />
              </div>
              {stockInsights.insights && (
                <Button type="button" variant="link" className="mt-1 px-0" onClick={() => fetchStockInsights(newInvestment.symbol)} loading={isFetchingInsights}>
                  {!isFetchingInsights && <Sparkles className="h-4 w-4 text-muted-foreground" aria-hidden="true" />}
                  {isFetchingInsights ? 'Loading…' : 'View AI insights'}
                </Button>
              )}
            </div>
          )}

          {stockInsights?.insights && (
            <div className="rounded-card border border-border bg-card px-4 py-4 text-sm text-foreground">
              <p className="flex items-center gap-2 font-medium">
                <Sparkles className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                AI investment insights
              </p>
              <div className="mt-2 whitespace-pre-wrap">{stockInsights.insights}</div>
              {stockInsights.canInvest !== undefined && (
                <div className="mt-3 border-t border-border pt-3 font-medium">
                  {stockInsights.canInvest ? (
                    <p>At this quote, your entered budget covers about <span className="font-figure text-sm">{stockInsights.affordableShares}</span> shares before fees and taxes.</p>
                  ) : (
                    <p>Your entered budget is below the current quote for one share.</p>
                  )}
                </div>
              )}
              <AIDisclosure className="mt-3 border-t border-border pt-3" />
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="shares">Shares or units</Label>
              <Input {...sharesField.input} className="mt-1.5 font-figure" type="number" inputMode="decimal" min="0.001" step="0.001" value={newInvestment.shares || ''} onChange={(e) => { clearError('shares'); setNewInvestment({ ...newInvestment, shares: parseFloat(e.target.value) || 0 }); }} placeholder="e.g., 10" />
              {sharesField.message}
            </div>
            <div>
              <Label htmlFor="price">Current price (₹)</Label>
              <Input {...priceField.input} className="mt-1.5 font-figure" type="number" inputMode="decimal" min="0.01" step="0.01" value={newInvestment.currentPrice || ''} onChange={(e) => { clearError('currentPrice'); setNewInvestment({ ...newInvestment, currentPrice: parseFloat(e.target.value) || 0 }); }} placeholder="e.g., 2845.50" />
              {priceField.message}
            </div>
            <div>
              <Label htmlFor="purchasePrice">Purchase price (₹)</Label>
              <Input {...purchasePriceField.input} className="mt-1.5 font-figure" type="number" inputMode="decimal" min="0.01" step="0.01" value={newInvestment.purchasePrice || ''} onChange={(e) => { clearError('purchasePrice'); setNewInvestment({ ...newInvestment, purchasePrice: parseFloat(e.target.value) || 0 }); }} placeholder="e.g., 2600.00" />
              {purchasePriceField.message}
            </div>
            <div>
              <Label htmlFor="purchaseDate">Purchase date</Label>
              <Input {...purchaseDateField.input} className="mt-1.5 font-figure" type="date" min="1950-01-01" max={indiaToday()} value={newInvestment.purchaseDate} onChange={(e) => { clearError('purchaseDate'); setNewInvestment({ ...newInvestment, purchaseDate: e.target.value }); }} />
              {purchaseDateField.message}
            </div>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={addInvestment} loading={createMutation.isPending}>
            {createMutation.isPending ? 'Adding…' : 'Add investment'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AddInvestmentDialog;

