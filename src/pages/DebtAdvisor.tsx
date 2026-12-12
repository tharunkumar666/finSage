import { useMemo, useRef, useState } from 'react';
import { AlertCircle, ArrowDownRight, RefreshCw, Target, TrendingDown, Wallet } from 'lucide-react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import { useDebts, useCreateDebt, useUpdateDebt, useDeleteDebt } from '@/hooks/useDebts';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { calculatePayoffPlan, type PayoffStrategy } from '@/lib/payoffPlan';
import type { Debt } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

type DebtDraft = { name: string; balance: string; minimumPayment: string; interestRate: string; type: string };
const emptyDraft: DebtDraft = { name: '', balance: '', minimumPayment: '', interestRate: '', type: 'credit_card' };
const formatRupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;

const DebtAdvisor = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data: debts = [], isLoading, error } = useDebts();
  const createDebt = useCreateDebt();
  const updateDebt = useUpdateDebt();
  const deleteDebt = useDeleteDebt();
  const [strategy, setStrategy] = useState<PayoffStrategy>('avalanche');
  const [extraPayment, setExtraPayment] = useState(200);
  const [newDebt, setNewDebt] = useState<DebtDraft>(emptyDraft);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const activeEditId = useRef<string | null>(null);

  const validDebts = useMemo(() => debts.filter((debt) => {
    const balance = Number(debt.balance);
    const interestRate = Number(debt.interest_rate);
    const minimumPayment = Number(debt.minimum_payment ?? 0);
    return Number.isFinite(balance) && balance >= 0 && Number.isFinite(interestRate) && interestRate >= 0 && interestRate <= 100 && Number.isFinite(minimumPayment) && minimumPayment >= 0;
  }), [debts]);
  const validDebtIds = new Set(validDebts.map((debt) => debt.id));
  const invalidDebts = debts.filter((debt) => !validDebtIds.has(debt.id));

  const results = useMemo(() => calculatePayoffPlan(
    validDebts.map((debt) => ({
      id: debt.id,
      name: debt.name,
      balance: Number(debt.balance),
      interestRate: Number(debt.interest_rate),
      minimumPayment: Number(debt.minimum_payment ?? 0),
    })),
    extraPayment,
    strategy,
  ), [validDebts, extraPayment, strategy]);
  const displayDebts = useMemo(() => {
    const plannedRows = results.debts.flatMap((result) => {
      const savedDebt = debts.find((item) => item.id === result.id);
      return savedDebt ? [{ result, savedDebt }] : [];
    });
    const plannedIds = new Set(plannedRows.map(({ savedDebt }) => savedDebt.id));
    return [
      ...plannedRows,
      ...debts.filter((savedDebt) => !plannedIds.has(savedDebt.id)).map((savedDebt) => ({ result: null, savedDebt })),
    ];
  }, [results.debts, debts]);

  const addDebt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submittedDraft = newDebt;
    if (!submittedDraft.name.trim() || !Number.isFinite(Number(submittedDraft.balance)) || Number(submittedDraft.balance) <= 0 || !Number.isFinite(Number(submittedDraft.interestRate)) || Number(submittedDraft.interestRate) < 0 || Number(submittedDraft.interestRate) > 100 || !Number.isFinite(Number(submittedDraft.minimumPayment || 0)) || Number(submittedDraft.minimumPayment || 0) < 0) {
      toast({ title: 'Check the debt details', description: 'Enter a name, positive balance, a rate from 0 to 100%, and a non-negative minimum payment.', variant: 'destructive' });
      return;
    }
    try {
      await createDebt.mutateAsync({
        name: submittedDraft.name.trim(),
        type: submittedDraft.type,
        balance: Number(submittedDraft.balance),
        interest_rate: Number(submittedDraft.interestRate),
        minimum_payment: Number(submittedDraft.minimumPayment || 0),
      });
      setNewDebt((current) => Object.keys(emptyDraft).every((key) => current[key as keyof DebtDraft] === submittedDraft[key as keyof DebtDraft]) ? emptyDraft : current);
      toast({ title: 'Debt saved', description: 'The balance is now included in your payoff plan.' });
    } catch {
      toast({ title: 'Could not save debt', description: 'Check your connection and try again.', variant: 'destructive' });
    }
  };

  const saveDebt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingDebt) return;
    const submittedDebt = editingDebt;
    if (!submittedDebt.name.trim() || !Number.isFinite(Number(submittedDebt.balance)) || Number(submittedDebt.balance) < 0 || !Number.isFinite(Number(submittedDebt.interest_rate)) || Number(submittedDebt.interest_rate) < 0 || Number(submittedDebt.interest_rate) > 100 || !Number.isFinite(Number(submittedDebt.minimum_payment ?? 0)) || Number(submittedDebt.minimum_payment ?? 0) < 0) {
      toast({ title: 'Check the debt details', description: 'Enter a name, valid balance, rate from 0 to 100%, and a non-negative minimum payment.', variant: 'destructive' });
      return;
    }
    try {
      await updateDebt.mutateAsync({
        id: submittedDebt.id,
        name: submittedDebt.name.trim(),
        type: submittedDebt.type,
        balance: Number(submittedDebt.balance),
        interest_rate: Number(submittedDebt.interest_rate),
        minimum_payment: Number(submittedDebt.minimum_payment ?? 0),
      });
      if (activeEditId.current === submittedDebt.id) {
        activeEditId.current = null;
        setIsEditDialogOpen(false);
        setEditingDebt(null);
      }
      toast({ title: 'Debt updated', description: 'Your payoff schedule has been recalculated.' });
    } catch {
      toast({ title: 'Could not update debt', description: 'Check the values and try again.', variant: 'destructive' });
    }
  };

  const removeDebt = async (id: string) => {
    try {
      await deleteDebt.mutateAsync(id);
      toast({ title: 'Debt removed', description: 'The payoff plan has been recalculated.' });
    } catch {
      toast({ title: 'Could not remove debt', description: 'Check your connection and try again.', variant: 'destructive' });
    }
  };

  const openEdit = (debt: Debt) => {
    activeEditId.current = debt.id;
    setEditingDebt(debt);
    setIsEditDialogOpen(true);
  };

  const closeEditDialog = (open: boolean) => {
    setIsEditDialogOpen(open);
    if (!open) {
      activeEditId.current = null;
      setEditingDebt(null);
    }
  };

  return (
    <div className="min-h-dvh bg-background pb-20 md:pb-0">
      <Header />
      <PageTransition>
        <main id="main-content" role="main" className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
          <div className="mb-7 flex flex-col gap-3 border-b border-border pb-6 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium text-primary"><ArrowDownRight className="h-4 w-4" aria-hidden="true" /> A plan that fits your monthly budget</p>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Debt payoff planner</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Compare payoff order, understand the interest cost, and see how your balance changes month by month.</p>
            </div>
            <p className="max-w-xs text-xs leading-5 text-muted-foreground">Estimates use the rates and minimums you enter. Your lender’s terms may differ.</p>
          </div>

          {isLoading ? (
            <Card><CardContent className="p-8 text-sm text-muted-foreground">Loading your saved debts…</CardContent></Card>
          ) : error && debts.length === 0 ? (
            <Card className="mx-auto max-w-xl border-destructive/30"><CardContent className="p-8 text-center">
              <AlertCircle className="mx-auto mb-3 h-8 w-8 text-destructive" aria-hidden="true" />
              <h2 className="font-semibold text-foreground">Your debts couldn’t be loaded</h2>
              <p className="mt-2 text-sm text-muted-foreground">Check the connection and retry. No debt changes were made by this page.</p>
              <Button className="mt-5" variant="outline" onClick={() => { void queryClient.invalidateQueries({ queryKey: ['debts', user?.id] }); }}><RefreshCw className="mr-2 h-4 w-4" />Retry</Button>
            </CardContent></Card>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(17rem,.72fr)_minmax(0,1.28fr)] lg:gap-7">
              {error && debts.length > 0 && <div role="status" className="lg:col-span-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-foreground">The latest refresh failed. Showing the last available debt data.</div>}
              <aside className="space-y-5">
                <Card className="rounded-xl shadow-none">
                  <CardHeader className="pb-4"><CardTitle className="text-base">Add a balance</CardTitle><CardDescription>Saved privately to your account</CardDescription></CardHeader>
                  <CardContent>
                    <form className="space-y-4" onSubmit={addDebt}>
                      <div className="space-y-2"><Label htmlFor="debtName">Debt name</Label><Input id="debtName" maxLength={100} required value={newDebt.name} onChange={(event) => setNewDebt({ ...newDebt, name: event.target.value })} placeholder="Credit card" /></div>
                      <div className="space-y-2"><Label htmlFor="debtType">Type</Label><Select value={newDebt.type} onValueChange={(type) => setNewDebt({ ...newDebt, type })}><SelectTrigger id="debtType"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="credit_card">Credit card</SelectItem><SelectItem value="student_loan">Student loan</SelectItem><SelectItem value="personal_loan">Personal loan</SelectItem><SelectItem value="auto_loan">Auto loan</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2"><Label htmlFor="balance">Balance (₹)</Label><Input id="balance" type="number" inputMode="decimal" min="0.01" step="0.01" required value={newDebt.balance} onChange={(event) => setNewDebt({ ...newDebt, balance: event.target.value })} /></div>
                        <div className="space-y-2"><Label htmlFor="interestRate">APR (%)</Label><Input id="interestRate" type="number" inputMode="decimal" min="0" max="100" step="0.01" required value={newDebt.interestRate} onChange={(event) => setNewDebt({ ...newDebt, interestRate: event.target.value })} /></div>
                      </div>
                      <div className="space-y-2"><Label htmlFor="minimumPayment">Minimum monthly payment (₹)</Label><Input id="minimumPayment" type="number" inputMode="decimal" min="0" step="0.01" value={newDebt.minimumPayment} onChange={(event) => setNewDebt({ ...newDebt, minimumPayment: event.target.value })} /></div>
                      <Button className="w-full" type="submit" disabled={createDebt.isPending}>{createDebt.isPending ? 'Saving…' : 'Save debt'}</Button>
                    </form>
                  </CardContent>
                </Card>

                <Card className="rounded-xl shadow-none">
                  <CardHeader className="pb-4"><CardTitle className="text-base">Choose a payoff order</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    <button type="button" aria-pressed={strategy === 'avalanche'} onClick={() => setStrategy('avalanche')} className={`w-full rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${strategy === 'avalanche' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}>
                      <span className="block text-sm font-semibold text-foreground">Avalanche</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">Highest interest first. Usually lowers total interest.</span>
                    </button>
                    <button type="button" aria-pressed={strategy === 'snowball'} onClick={() => setStrategy('snowball')} className={`w-full rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${strategy === 'snowball' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}>
                      <span className="block text-sm font-semibold text-foreground">Snowball</span><span className="mt-1 block text-xs leading-5 text-muted-foreground">Smallest balance first. Clears accounts sooner.</span>
                    </button>
                    <div className="space-y-2 pt-2"><Label htmlFor="extraPayment">Extra amount each month (₹)</Label><Input id="extraPayment" type="number" inputMode="decimal" min="0" step="100" value={extraPayment} onChange={(event) => setExtraPayment(Math.max(0, Number(event.target.value) || 0))} /><p className="text-xs leading-5 text-muted-foreground">Added to your minimum payments and rolled forward as balances clear.</p></div>
                  </CardContent>
                </Card>
              </aside>

              <div className="space-y-5">
                {invalidDebts.length > 0 && <div role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm leading-5 text-foreground">{invalidDebts.length} saved {invalidDebts.length === 1 ? 'debt has' : 'debts have'} invalid values and {invalidDebts.length === 1 ? 'is' : 'are'} excluded from this estimate. Edit or remove {invalidDebts.length === 1 ? 'it' : 'them'} below.</div>}
                {debts.length === 0 ? (
                  <Card className="rounded-xl border-dashed shadow-none"><CardContent className="flex min-h-52 flex-col items-center justify-center p-8 text-center">
                    <Wallet className="mb-3 h-8 w-8 text-primary" aria-hidden="true" />
                    <h2 className="font-semibold text-foreground">Start with one balance</h2>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Add your debt details to compare payoff methods and see a month-by-month estimate.</p>
                  </CardContent></Card>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Summary value={formatRupees(results.totalDebt)} label={invalidDebts.length > 0 ? 'Planned balance' : 'Total balance'} icon={<Wallet className="h-4 w-4" />} />
                      <Summary value={results.paidOff ? (results.totalDebt === 0 ? 'Already clear' : `${Math.floor(results.totalMonths / 12)}y ${results.totalMonths % 12}m`) : results.projectionLimitReached ? 'Beyond projection' : 'Balance not declining'} label="Estimated payoff" icon={<Target className="h-4 w-4" />} />
                      <Summary value={formatRupees(results.totalInterest)} label="Estimated interest" icon={<TrendingDown className="h-4 w-4" />} />
                    </div>

                    {!results.paidOff && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm leading-5 text-foreground">{results.projectionLimitReached ? 'At least one balance remains after the 100-year projection. The totals below are partial estimates.' : 'At these payment amounts, at least one balance is not shrinking. Increase its minimum or the extra monthly amount to see a payoff date.'}</p>}

                    <Card className="overflow-hidden rounded-xl shadow-none">
                      <CardHeader className="border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
                        <div><CardTitle className="text-base">Balance over time</CardTitle><CardDescription className="mt-1">{strategy === 'avalanche' ? 'Avalanche' : 'Snowball'} estimate · monthly steps</CardDescription></div>
                        <div className="flex flex-wrap gap-4 pt-2 text-xs text-muted-foreground sm:pt-0"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#e66a58]" />Remaining balance</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#5ca9cc]" />Total paid</span></div>
                      </CardHeader>
                      <CardContent className="pt-5">
                        <div className="h-64 w-full sm:h-80" role="group" aria-label={`Debt payoff projection over ${results.totalMonths} months`}>
                          <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={results.schedule} accessibilityLayer margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                              <defs><linearGradient id="payoffBalanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e66a58" stopOpacity={0.32} /><stop offset="95%" stopColor="#e66a58" stopOpacity={0.02} /></linearGradient></defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                              <XAxis dataKey="month" tickFormatter={(month) => month === 0 ? 'Now' : month % 12 === 0 ? `${month / 12}y` : ''} interval={0} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                              <YAxis width={68} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                              <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(month) => month === 0 ? 'Today' : `Month ${month}`} />
                              <Area type="monotone" dataKey="remainingBalance" stroke="#e66a58" fill="url(#payoffBalanceFill)" strokeWidth={2.5} name="Remaining balance" />
                              <Line type="monotone" dataKey="totalPaid" stroke="#5ca9cc" strokeWidth={2} dot={false} name="Total paid" />
                            </ComposedChart>
                          </ResponsiveContainer>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">Estimates compound interest monthly and assume each minimum payment remains unchanged. This is a planning tool, not lender advice.</p>
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl shadow-none">
                      <CardHeader className="pb-3"><CardTitle className="text-base">Your debts</CardTitle><CardDescription>Priority follows the selected strategy. Edit details to update the chart.</CardDescription></CardHeader>
                      <CardContent className="divide-y divide-border pt-0">
                        {displayDebts.map(({ result, savedDebt }, index) => {
                          const balance = Number(savedDebt.balance);
                          const interestRate = Number(savedDebt.interest_rate);
                          const minimumPayment = Number(savedDebt.minimum_payment ?? 0);
                          const hasInvalidValues = !Number.isFinite(balance) || balance < 0 || !Number.isFinite(interestRate) || interestRate < 0 || interestRate > 100 || !Number.isFinite(minimumPayment) || minimumPayment < 0;
                          return (
                            <div key={savedDebt.id} className="flex flex-col gap-3 py-4 first:pt-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0"><div className="flex items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{result ? index + 1 : '–'}</span><h3 className="truncate text-sm font-semibold text-foreground">{savedDebt.name}</h3></div><p className="mt-1 pl-8 text-xs text-muted-foreground">{Number.isFinite(interestRate) ? `${interestRate}% APR` : 'Invalid APR'} · {Number.isFinite(minimumPayment) && minimumPayment ? `${formatRupees(minimumPayment)}/mo minimum` : 'No minimum entered'}</p></div>
                              <div className="flex items-center justify-between gap-4 sm:justify-end"><div className="text-left sm:text-right"><p className="text-sm font-semibold tabular-nums text-foreground">{Number.isFinite(balance) ? formatRupees(balance) : 'Invalid balance'}</p><p className="mt-1 text-xs text-muted-foreground">{hasInvalidValues ? 'Correct values to include in the estimate' : result ? (result.payoffMonth ? `Cleared in month ${result.payoffMonth}` : 'No payoff date within the projection') + ` · ${formatRupees(result.interestAccrued)} interest accrued` : 'Paid off · no balance to plan'}</p></div><DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="outline" size="sm" aria-label={`Options for ${savedDebt.name}`}>Options</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openEdit(savedDebt)}>Edit debt</DropdownMenuItem><DropdownMenuItem className="text-destructive" onClick={() => void removeDebt(savedDebt.id)}>Remove debt</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
                            </div>
                          );
                        })}
                      </CardContent>
                    </Card>
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      </PageTransition>

      <Dialog open={isEditDialogOpen} onOpenChange={closeEditDialog}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit debt details</DialogTitle><DialogDescription>Update the saved balance and payment amounts.</DialogDescription></DialogHeader>
          {editingDebt && <form className="space-y-4" onSubmit={saveDebt}>
            <div className="space-y-2"><Label htmlFor="editName">Debt name</Label><Input id="editName" required maxLength={100} value={editingDebt.name} onChange={(event) => setEditingDebt({ ...editingDebt, name: event.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="editBalance">Balance (₹)</Label><Input id="editBalance" type="number" min="0" step="0.01" required value={editingDebt.balance} onChange={(event) => setEditingDebt({ ...editingDebt, balance: Number(event.target.value) })} /></div>
              <div className="space-y-2"><Label htmlFor="editRate">APR (%)</Label><Input id="editRate" type="number" min="0" max="100" step="0.01" required value={editingDebt.interest_rate} onChange={(event) => setEditingDebt({ ...editingDebt, interest_rate: Number(event.target.value) })} /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="editMinimum">Minimum monthly payment (₹)</Label><Input id="editMinimum" type="number" min="0" step="0.01" value={editingDebt.minimum_payment ?? 0} onChange={(event) => setEditingDebt({ ...editingDebt, minimum_payment: Number(event.target.value) })} /></div>
            <Button className="w-full" type="submit" disabled={updateDebt.isPending}>{updateDebt.isPending ? 'Saving…' : 'Save changes'}</Button>
          </form>}
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
};

function Summary({ value, label, icon }: { value: string; label: string; icon: React.ReactNode }) {
  return <Card className="rounded-xl shadow-none"><CardContent className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 truncate font-display text-xl font-semibold tabular-nums text-foreground">{value}</p></div><span className="text-primary" aria-hidden="true">{icon}</span></CardContent></Card>;
}

export default DebtAdvisor;
