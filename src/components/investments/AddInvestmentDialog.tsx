import IndiaStockLinks from './IndiaStockLinks';
import { useEffect, useState } from 'react';
import { ArrowUpRight, RefreshCw, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { DeltaPill } from '@/components/ui/delta-pill';
import { FieldError } from '@/components/ui/field-error';
import { AIDisclosure } from '@/components/ui/ai-disclosure';
import { useCreateInvestment } from '@/hooks/useInvestments';
import { getStockInsights } from '@/services/ai';
import type { StockInsightsResponse } from '@/types';

const investmentSchema = z.object({
  name: z.string().trim().min(1, 'Investment name is required').max(100, 'Name must be less than 100 characters'),
  symbol: z.string().trim().min(1, 'Symbol is required').max(20, 'Symbol must be 20 characters or fewer'),
  shares: z.number().positive('Shares must be greater than 0'),
  currentPrice: z.number().positive('Price must be greater than 0'),
  // 0 or blank means "not entered", so the current price is used instead.
  purchasePrice: z.preprocess((v) => (typeof v === 'number' && v > 0 ? v : v === 0 || v === '' || v == null || Number.isNaN(v) ? undefined : v), z.number().positive('Purchase price must be greater than 0').optional()),
  purchaseDate: z.string().optional()
});

type FieldKey = 'name' | 'symbol' | 'shares' | 'currentPrice' | 'purchasePrice' | 'purchaseDate';
// Schema keys mapped to the input ids they describe; order is the visual order, so the first error gets focus.
const fieldIds: Record<FieldKey, string> = { name: 'name', symbol: 'symbol', shares: 'shares', currentPrice: 'price', purchasePrice: 'purchasePrice', purchaseDate: 'purchaseDate' };
const fieldOrder: FieldKey[] = ['name', 'symbol', 'shares', 'currentPrice', 'purchasePrice', 'purchaseDate'];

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
  const [stockInsights, setStockInsights] = useState<StockInsightsResponse | null>(null);
  const [isValidatingStock, setIsValidatingStock] = useState(false);
  const [isFetchingInsights, setIsFetchingInsights] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [newInvestment, setNewInvestment] = useState({
    name: '',
    symbol: '',
    shares: 0,
    currentPrice: 0,
    purchasePrice: 0,
    purchaseDate: new Date().toISOString().split('T')[0]
  });

  // A closed dialog forgets its old field errors.
  useEffect(() => {
    if (!open) setFieldErrors({});
  }, [open]);

  const clearError = (key: FieldKey) => setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const validateAndFetchStockData = async (symbol: string) => {
    if (!symbol || symbol.length < 2) {
      setStockInsights(null);
      return;
    }
    setIsValidatingStock(true);
    try {
      const data = await getStockInsights({ symbol: symbol.trim().toUpperCase(), action: 'price' });
      setStockInsights(data);
      // Save the symbol that was actually priced (TCS may resolve to TCS.NS), so later refreshes match it.
      setNewInvestment(prev => ({ ...prev, symbol: data.symbol, name: data.name, currentPrice: data.currentPrice, purchasePrice: data.currentPrice }));
      toast({ title: 'Stock validated', description: `${data.name}: current price ₹${data.currentPrice.toLocaleString('en-IN')}` });
    } catch (error) {
      console.error('Error validating stock:', error);
      toast({ title: 'Stock lookup failed', description: error instanceof Error ? error.message : 'Please check the symbol and try again.', variant: 'destructive' });
      setStockInsights(null);
    } finally {
      setIsValidatingStock(false);
    }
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
        purchase_date: validatedData.purchaseDate || new Date().toISOString().split('T')[0],
      });
      setNewInvestment({ name: '', symbol: '', shares: 0, currentPrice: 0, purchasePrice: 0, purchaseDate: new Date().toISOString().split('T')[0] });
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
        toast({ title: 'Invalid input', description: error.issues[0].message, variant: 'destructive' });
      } else {
        toast({ title: 'Error', description: 'Failed to add investment', variant: 'destructive' });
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
  const symbolField = field('symbol', 'Any stock on Yahoo Finance: TCS.NS (NSE), TCS.BO (BSE), AAPL (US), HSBA.L (London), 7203.T (Tokyo). Prices are converted to ₹.');
  const sharesField = field('shares');
  const priceField = field('currentPrice', 'Listed stocks update automatically at 12:00 and 00:00 IST.');
  const purchasePriceField = field('purchasePrice');
  const purchaseDateField = field('purchaseDate');
  const priceChangePercent = stockInsights ? (stockInsights.priceChange < 0 ? -1 : 1) * Math.abs(stockInsights.priceChangePercent) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add new investment</DialogTitle>
          <DialogDescription>Enter the details of your new investment.</DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div>
            <Label htmlFor="name">Investment name</Label>
            <Input {...nameField.input} className="mt-1.5" value={newInvestment.name} onChange={(e) => { clearError('name'); setNewInvestment({ ...newInvestment, name: e.target.value }); }} placeholder="e.g., Reliance Industries" />
            {nameField.message}
          </div>
          <div>
            <Label htmlFor="symbol">Symbol</Label>
            <div className="mt-1.5 flex gap-2">
              <Input {...symbolField.input} value={newInvestment.symbol} onChange={(e) => { clearError('symbol'); setNewInvestment({ ...newInvestment, symbol: e.target.value.toUpperCase() }); }} onBlur={(e) => validateAndFetchStockData(e.target.value)} placeholder="e.g., TCS.NS or AAPL" className="flex-1 font-figure" />
              <Button type="button" variant="outline" size="icon" aria-label="Look up symbol" onClick={() => validateAndFetchStockData(newInvestment.symbol)} disabled={isValidatingStock || !newInvestment.symbol} className="shrink-0">
                <RefreshCw className={cn('h-4 w-4', isValidatingStock && 'motion-safe:animate-spin')} aria-hidden="true" />
              </Button>
            </div>
            {symbolField.message}
          </div>

          {stockInsights && (
            <div className="rounded-card border border-border bg-secondary px-4 py-4 text-sm text-foreground">
              <p className="font-medium text-foreground">{stockInsights.name}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="text-muted-foreground">Current: <span className="font-figure text-sm text-foreground">₹{stockInsights.currentPrice.toLocaleString('en-IN')}</span></span>
                <DeltaPill value={priceChangePercent} format="percent" />
                {stockInsights.quotedCurrency && stockInsights.quotedCurrency !== 'INR' && stockInsights.quotedPrice !== undefined && (
                  <span className="text-muted-foreground">Quoted at <span className="font-figure text-sm">{stockInsights.quotedPrice.toLocaleString('en-IN')} {stockInsights.quotedCurrency}</span></span>
                )}
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Indicative quote from Yahoo Finance. Confirm the latest price before acting.</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-4">
                <a
                  className={inkLink}
                  href={`https://www.google.com/search?q=${encodeURIComponent(`Google Finance ${stockInsights.symbol}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Verify {stockInsights.symbol} on Google Finance <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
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
              <Label htmlFor="shares">Number of shares</Label>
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
              <Input {...purchaseDateField.input} className="mt-1.5 font-figure" type="date" value={newInvestment.purchaseDate} onChange={(e) => { clearError('purchaseDate'); setNewInvestment({ ...newInvestment, purchaseDate: e.target.value }); }} />
              {purchaseDateField.message}
            </div>
          </div>
          <Button type="button" size="lg" onClick={addInvestment} className="w-full" loading={createMutation.isPending}>
            {createMutation.isPending ? 'Adding…' : 'Add investment'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddInvestmentDialog;

