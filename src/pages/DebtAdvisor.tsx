import { useMemo, useState } from 'react';
import { AlertCircle, ArrowDownRight, RefreshCw, Target, TrendingDown, Wallet } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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

type DebtDraft = { name: string; balance: string; minimumPayment: string; interestRate: string; type: string };
const emptyDraft: DebtDraft = { name: '', balance: '', minimumPayment: '', interestRate: '', type: 'credit_card' };
const formatRupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;

const DebtAdvisor = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: debts = [], isLoading, error } = useDebts();
  const createDebt = useCreateDebt();
  const updateDebt = useUpdateDebt();
  const deleteDebt = useDeleteDebt();
  const [strategy, setStrategy] = useState<PayoffStrategy>('avalanche');
  const [extraPayment, setExtraPayment] = useState(200);
  const [newDebt, setNewDebt] = useState<DebtDraft>(emptyDraft);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const results = useMemo(() => calculatePayoffPlan(
    debts.map((debt) => ({
      id: debt.id,
      name: debt.name,
      balance: Number(debt.balance),
      interestRate: Number(debt.interest_rate),
      minimumPayment: Number(debt.minimum_payment ?? 0),
    })),
    extraPayment,
    strategy,
  ), [debts, extraPayment, strategy]);

  const addDebt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newDebt.name.trim() || Number(newDebt.balance) <= 0 || Number(newDebt.interestRate) < 0 || Number(newDebt.interestRate) > 100 || Number(newDebt.minimumPayment || 0) < 0) {
      toast({ title: 'Check the debt details', description: 'Enter a name, positive balance, a rate from 0 to 100%, and a non-negative minimum payment.', variant: 'destructive' });
      return;
    }
    try {
      await createDebt.mutateAsync({
        name: newDebt.name.trim(),
        type: newDebt.type,
        balance: Number(newDebt.balance),
        interest_rate: Number(newDebt.interestRate),
        minimum_payment: Number(newDebt.minimumPayment || 0),
      });
      setNewDebt(emptyDraft);
      toast({ title: 'Debt saved', description: 'The balance is now included in your payoff plan.' });
    } catch {
      toast({ title: 'Could not save debt', description: 'Check your connection and try again.', variant: 'destructive' });
    }
  };

  const saveDebt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingDebt) return;
    try {
      await updateDebt.mutateAsync({
        id: editingDebt.id,
        name: editingDebt.name.trim(),
        type: editingDebt.type,
        balance: Number(editingDebt.balance),
        interest_rate: Number(editingDebt.interest_rate),
        minimum_payment: Number(editingDebt.minimum_payment ?? 0),
      });
      setIsEditDialogOpen(false);
      setEditingDebt(null);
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
    setEditingDebt(debt);
    setIsEditDialogOpen(true);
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
          ) : error ? (
            <Card className="mx-auto max-w-xl border-destructive/30"><CardContent className="p-8 text-center">
              <AlertCircle className="mx-auto mb-3 h-8 w-8 text-destructive" aria-hidden="true" />
              <h2 className="font-semibold text-foreground">Your debts couldn’t be loaded</h2>
              <p className="mt-2 text-sm text-muted-foreground">Check the connection and retry. Your saved data has not been changed.</p>
              <Button className="mt-5" variant="outline" onClick={() => queryClient.invalidateQueries({ queryKey: ['debts'] })}><RefreshCw className="mr-2 h-4 w-4" />Retry</Button>
            </CardContent></Card>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(17rem,.72fr)_minmax(0,1.28fr)] lg:gap-7">
              <aside className="space-y-5">
                <Card className="rounded-xl shadow-none">
                  <CardHeader className="pb-4"><CardTitle className="text-base">Add a balance</CardTitle><CardDescription>Saved privately to your account</CardDescription></CardHeader>
                  <CardContent>
                    <form className="space-y-4" onSubmit={addDebt}>
                      <div className="space-y-2"><Label htmlFor="debtName">Debt name</Label><Input id="debtName" maxLength={100} required disabled={createDebt.isPending} value={newDebt.name} onChange={(event) => setNewDebt({ ...newDebt, name: event.target.value })} placeholder="Credit card" /></div>
                      <div className="space-y-2"><Label htmlFor="debtType">Type</Label><Select disabled={createDebt.isPending} value={newDebt.type} onValueChange={(type) => setNewDebt({ ...newDebt, type })}><SelectTrigger id="debtType"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="credit_card">Credit card</SelectItem><SelectItem value="student_loan">Student loan</SelectItem><SelectItem value="personal_loan">Personal loan</SelectItem><SelectItem value="auto_loan">Auto loan</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2"><Label htmlFor="balance">Balance (₹)</Label><Input id="balance" type="number" inputMode="decimal" min="0.01" step="0.01" required disabled={createDebt.isPending} value={newDebt.balance} onChange={(event) => setNewDebt({ ...newDebt, balance: event.target.value })} /></div>
                        <div className="space-y-2"><Label htmlFor="interestRate">APR (%)</Label><Input id="interestRate" type="number" inputMode="decimal" min="0" max="100" step="0.01" required disabled={createDebt.isPending} value={newDebt.interestRate} onChange={(event) => setNewDebt({ ...newDebt, interestRate: event.target.value })} /></div>
                      </div>
                      <div className="space-y-2"><Label htmlFor="minimumPayment">Minimum monthly payment (₹)</Label><Input id="minimumPayment" type="number" inputMode="decimal" min="0" step="0.01" disabled={createDebt.isPending} value={newDebt.minimumPayment} onChange={(event) => setNewDebt({ ...newDebt, minimumPayment: event.target.value })} /></div>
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
                {debts.length === 0 ? (
                  <Card className="rounded-xl border-dashed shadow-none"><CardContent className="flex min-h-52 flex-col items-center justify-center p-8 text-center">
                    <Wallet className="mb-3 h-8 w-8 text-primary" aria-hidden="true" />
                    <h2 className="font-semibold text-foreground">Start with one balance</h2>
                    <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">Add your debt details to compare payoff methods and see a month-by-month estimate.</p>
                  </CardContent></Card>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <Summary value={formatRupees(results.totalDebt)} label="Total balance" icon={<Wallet className="h-4 w-4" />} />
                      <Summary value={results.paidOff ? `${Math.floor(results.totalMonths / 12)}y ${results.totalMonths % 12}m` : 'Not declining'} label="Estimated payoff" icon={<Target className="h-4 w-4" />} />
                      <Summary value={formatRupees(results.totalInterest)} label="Estimated interest" icon={<TrendingDown className="h-4 w-4" />} />
                    </div>

                    {!results.paidOff && <p role="status" className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm leading-5 text-foreground">At these payment amounts, at least one balance is not shrinking. Increase its minimum or the extra monthly amount to see a payoff date.</p>}

                    <Card className="overflow-hidden rounded-xl shadow-none">
                      <CardHeader className="border-b border-border/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
                        <div><CardTitle className="text-base">Balance over time</CardTitle><CardDescription className="mt-1">{strategy === 'avalanche' ? 'Avalanche' : 'Snowball'} estimate · monthly steps</CardDescription></div>
                        <div className="flex flex-wrap gap-4 pt-2 text-xs text-muted-foreground sm:pt-0"><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#e66a58]" />Remaining balance</span><span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#5ca9cc]" />Total paid</span></div>
                      </CardHeader>
                      <CardContent className="pt-5">
                        <div className="h-64 w-full sm:h-80" role="group" aria-label={`Debt payoff projection over ${results.totalMonths} months`}>
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={results.schedule} accessibilityLayer margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                              <defs><linearGradient id="payoffBalanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e66a58" stopOpacity={0.32} /><stop offset="95%" stopColor="#e66a58" stopOpacity={0.02} /></linearGradient></defs>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                              <XAxis dataKey="month" tickFormatter={(month) => month === 0 ? 'Now' : month % 12 === 0 ? `${month / 12}y` : ''} interval={0} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                              <YAxis width={68} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                              <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(month) => month === 0 ? 'Today' : `Month ${month}`} />
                              <Area type="monotone" dataKey="remainingBalance" stroke="#e66a58" fill="url(#payoffBalanceFill)" strokeWidth={2.5} name="Remaining balance" />
                              <Line type="monotone" dataKey="totalPaid" stroke="#5ca9cc" strokeWidth={2} dot={false} name="Total paid" />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                        <p className="mt-2 text-xs leading-5 text-muted-foreground">Estimates compound interest monthly and assume each minimum payment remains unchanged. This is a planning tool, not lender advice.</p>
                      </CardContent>
                    </Card>

                    <Card className="rounded-xl shadow-none">
                      <CardHeader className="pb-3"><CardTitle className="text-base">Your debts</CardTitle><CardDescription>Priority follows the selected strategy. Edit details to update the chart.</CardDescription></CardHeader>
                      <CardContent className="divide-y divide-border pt-0">
                        {results.debts.map((debt, index) => {
                          const savedDebt = debts.find((item) => item.id === debt.id);
                          if (!savedDebt) return null;
                          return (
                            <div key={debt.id} className="flex flex-col gap-3 py-4 first:pt-2 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0"><div className="flex items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">{index + 1}</span><h3 className="truncate text-sm font-semibold text-foreground">{debt.name}</h3></div><p className="mt-1 pl-8 text-xs text-muted-foreground">{debt.interestRate}% APR · {debt.minimumPayment ? `${formatRupees(debt.minimumPayment)}/mo minimum` : 'No minimum entered'}</p></div>
                              <div className="flex items-center justify-between gap-4 sm:justify-end"><div className="text-left sm:text-right"><p className="text-sm font-semibold tabular-nums text-foreground">{formatRupees(debt.balance)}</p><p className="mt-1 text-xs text-muted-foreground">{debt.payoffMonth ? `Cleared in month ${debt.payoffMonth}` : 'No payoff date yet'} · {formatRupees(debt.interestAccrued)} interest</p></div><DropdownMenu><DropdownMenuTrigger asChild><Button type="button" variant="outline" size="sm" aria-label={`Options for ${debt.name}`}>Options</Button></DropdownMenuTrigger><DropdownMenuContent align="end"><DropdownMenuItem onClick={() => openEdit(savedDebt)}>Edit debt</DropdownMenuItem><DropdownMenuItem className="text-destructive" onClick={() => void removeDebt(debt.id)}>Remove debt</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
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

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit debt details</DialogTitle><DialogDescription>Update the saved balance and payment amounts.</DialogDescription></DialogHeader>
          {editingDebt && <form className="space-y-4" onSubmit={saveDebt}>
            <div className="space-y-2"><Label htmlFor="editName">Debt name</Label><Input id="editName" required maxLength={100} disabled={updateDebt.isPending} value={editingDebt.name} onChange={(event) => setEditingDebt({ ...editingDebt, name: event.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="editBalance">Balance (₹)</Label><Input id="editBalance" type="number" min="0" step="0.01" required disabled={updateDebt.isPending} value={editingDebt.balance} onChange={(event) => setEditingDebt({ ...editingDebt, balance: Number(event.target.value) })} /></div>
              <div className="space-y-2"><Label htmlFor="editRate">APR (%)</Label><Input id="editRate" type="number" min="0" max="100" step="0.01" required disabled={updateDebt.isPending} value={editingDebt.interest_rate} onChange={(event) => setEditingDebt({ ...editingDebt, interest_rate: Number(event.target.value) })} /></div>
            </div>
            <div className="space-y-2"><Label htmlFor="editMinimum">Minimum monthly payment (₹)</Label><Input id="editMinimum" type="number" min="0" step="0.01" disabled={updateDebt.isPending} value={editingDebt.minimum_payment ?? 0} onChange={(event) => setEditingDebt({ ...editingDebt, minimum_payment: Number(event.target.value) })} /></div>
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
