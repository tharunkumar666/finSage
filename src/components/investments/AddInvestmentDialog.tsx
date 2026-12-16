import IndiaStockLinks from './IndiaStockLinks';
import { useState } from 'react';
import { ArrowUpRight, RefreshCw, Sparkles } from 'lucide-react';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useCreateInvestment } from '@/hooks/useInvestments';
import { getStockInsights } from '@/services/ai';
import type { StockInsightsResponse } from '@/types';

const investmentSchema = z.object({
  name: z.string().trim().min(1, 'Investment name is required').max(100, 'Name must be less than 100 characters'),
  symbol: z.string().trim().min(1, 'Symbol is required').max(10, 'Symbol must be less than 10 characters'),
  shares: z.number().positive('Shares must be greater than 0'),
  currentPrice: z.number().positive('Price must be greater than 0'),
  purchasePrice: z.number().positive('Purchase price must be greater than 0').optional(),
  purchaseDate: z.string().optional()
});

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
  const [newInvestment, setNewInvestment] = useState({
    name: '',
    symbol: '',
    shares: 0,
    currentPrice: 0,
    purchasePrice: 0,
    purchaseDate: new Date().toISOString().split('T')[0]
  });

  const validateAndFetchStockData = async (symbol: string) => {
    if (!symbol || symbol.length < 2) {
      setStockInsights(null);
      return;
    }
    setIsValidatingStock(true);
    try {
      const data = await getStockInsights({ symbol: symbol.trim().toUpperCase(), action: 'price' });
      setStockInsights(data);
      setNewInvestment(prev => ({ ...prev, name: data.name, currentPrice: data.currentPrice, purchasePrice: data.currentPrice }));
      toast({ title: 'Stock Validated', description: `${data.name}: current price ₹${data.currentPrice.toLocaleString('en-IN')}` });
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
      onOpenChange(false);
      onSuccess();
      toast({ title: 'Investment added', description: 'Your investment has been successfully added to your portfolio.' });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({ title: 'Invalid input', description: error.issues[0].message, variant: 'destructive' });
      } else {
        toast({ title: 'Error', description: 'Failed to add investment', variant: 'destructive' });
      }
    }
  };

  const buttonState = 'rounded-lg focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]';
  const outlineButton = `${buttonState} hover:bg-secondary hover:text-foreground`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add new investment</DialogTitle>
          <DialogDescription>Enter the details of your new investment.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Investment name</Label>
            <Input id="name" value={newInvestment.name} onChange={(e) => setNewInvestment({ ...newInvestment, name: e.target.value })} placeholder="e.g., Reliance Industries" />
          </div>
          <div>
            <Label htmlFor="symbol">Symbol</Label>
            <div className="flex gap-2">
              <Input id="symbol" value={newInvestment.symbol} onChange={(e) => setNewInvestment({ ...newInvestment, symbol: e.target.value.toUpperCase() })} onBlur={(e) => validateAndFetchStockData(e.target.value)} placeholder="e.g., RELIANCE.NS, TCS.NS" className="flex-1" />
              <Button type="button" variant="outline" size="icon" aria-label="Look up symbol" onClick={() => validateAndFetchStockData(newInvestment.symbol)} disabled={isValidatingStock || !newInvestment.symbol} className={`${outlineButton} shrink-0`}>
                <RefreshCw className={`h-4 w-4 ${isValidatingStock ? 'motion-safe:animate-spin' : ''}`} aria-hidden="true" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Add .NS for NSE or .BO for BSE stocks (e.g., RELIANCE.NS, TCS.BO, INFY.NS)</p>
          </div>

          {stockInsights && (
            <Alert className="rounded-xl border-border bg-secondary text-foreground">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <AlertDescription className="text-sm">
                <div className="font-semibold text-foreground">{stockInsights.name}</div>
                <div className="mt-1 text-foreground tabular-nums">
                  Current: ₹{stockInsights.currentPrice.toLocaleString('en-IN')}
                  <span className={stockInsights.priceChange < 0 ? 'text-destructive' : 'text-foreground'}>
                    {' '}({stockInsights.priceChange < 0 ? '−' : '+'}{Math.abs(stockInsights.priceChangePercent).toFixed(2)}%)
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">Indicative quote from Yahoo Finance. Confirm the latest price before acting.</p>
                <a
                  className="mt-2 inline-flex min-h-8 items-center gap-1 rounded-sm text-xs font-medium text-primary underline underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  href={`https://www.google.com/search?q=${encodeURIComponent(`Google Finance ${stockInsights.symbol}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Verify {stockInsights.symbol} on Google Finance <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </a>
                <IndiaStockLinks symbol={stockInsights.symbol} />
                {stockInsights.insights && (
                  <Button type="button" variant="link" size="sm" className="mt-2 ml-3 h-auto p-0 text-primary focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]" onClick={() => fetchStockInsights(newInvestment.symbol)} disabled={isFetchingInsights}>
                    {isFetchingInsights ? 'Loading…' : 'View AI Insights'}
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}

          {stockInsights?.insights && (
            <Alert className="rounded-xl border-border bg-card text-foreground">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              <AlertDescription className="text-sm text-foreground whitespace-pre-wrap">
                <div className="font-semibold mb-2">AI Investment Insights:</div>
                {stockInsights.insights}
                {stockInsights.canInvest !== undefined && (
                  <div className="mt-3 pt-3 border-t border-border">
                    {stockInsights.canInvest ? (
                      <div className="text-foreground">At this quote, your entered budget covers about {stockInsights.affordableShares} shares before fees and taxes.</div>
                    ) : (
                      <div className="text-destructive">Your entered budget is below the current quote for one share.</div>
                    )}
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}

          <div>
            <Label htmlFor="shares">Number of shares</Label>
            <Input id="shares" type="number" min="0.001" step="0.001" value={newInvestment.shares || ''} onChange={(e) => setNewInvestment({ ...newInvestment, shares: parseFloat(e.target.value) || 0 })} placeholder="e.g., 10" />
          </div>
          <div>
            <Label htmlFor="price">Current price (₹)</Label>
            <Input id="price" type="number" min="0.01" step="0.01" value={newInvestment.currentPrice || ''} onChange={(e) => setNewInvestment({ ...newInvestment, currentPrice: parseFloat(e.target.value) || 0 })} placeholder="e.g., 2845.50" />
          </div>
          <div>
            <Label htmlFor="purchasePrice">Purchase price (₹)</Label>
            <Input id="purchasePrice" type="number" min="0.01" step="0.01" value={newInvestment.purchasePrice || ''} onChange={(e) => setNewInvestment({ ...newInvestment, purchasePrice: parseFloat(e.target.value) || 0 })} placeholder="e.g., 2600.00" />
          </div>
          <div>
            <Label htmlFor="purchaseDate">Purchase date</Label>
            <Input id="purchaseDate" type="date" value={newInvestment.purchaseDate} onChange={(e) => setNewInvestment({ ...newInvestment, purchaseDate: e.target.value })} />
          </div>
          <Button type="button" onClick={addInvestment} className={`w-full ${buttonState}`} disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Adding…' : 'Add Investment'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddInvestmentDialog;

