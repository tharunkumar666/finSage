import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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
const formatDuration = (months: number) => `${Math.floor(months / 12)}y ${months % 12}m`;

/* Field messages, keyed by input id. Shown in the reserved line under each field after a failed submit. */
const fieldMessages: Record<string, string> = {
  debtName: 'Enter a name for this debt.',
  balance: 'Enter a balance above ₹0.',
  interestRate: 'Enter a rate from 0 to 100%.',
  minimumPayment: 'Enter ₹0 or more.',
  editName: 'Enter a name for this debt.',
  editBalance: 'Enter a balance of ₹0 or more.',
  editRate: 'Enter a rate from 0 to 100%.',
  editMinimum: 'Enter ₹0 or more.',
};

const pressable = 'transition-[color,background-color,border-color,transform] duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]';
const fieldClass = 'h-10 tabular-nums focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-[0.55] aria-[invalid=true]:border-destructive';
const ease = [0.16, 1, 0.3, 1] as const;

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
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const reduceMotion = useReducedMotion();
  const addFormShake = useAnimationControls();
  const editFormShake = useAnimationControls();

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

  const shake = (controls: ReturnType<typeof useAnimationControls>) => {
    if (reduceMotion) return;
    void controls.start({ x: [0, -6, 6, -3, 0], transition: { duration: 0.12, ease: 'linear' } });
  };

  const clearError = (id: string) => {
    if (!fieldErrors[id]) return;
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  /* Native validation (required, min, max) still blocks the submit; this mirrors it inline instead of the browser bubble. */
  const handleInvalid = (controls: ReturnType<typeof useAnimationControls>) => (event: React.FormEvent<HTMLInputElement>) => {
    event.preventDefault();
    const field = event.currentTarget;
    const isFirst = !field.form || field.form.querySelector(':invalid') === field;
    setFieldErrors((current) => ({ ...current, [field.id]: fieldMessages[field.id] ?? field.validationMessage }));
    if (isFirst) {
      field.focus();
      shake(controls);
    }
  };

  const addDebt = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newDebt.name.trim() || Number(newDebt.balance) <= 0 || Number(newDebt.interestRate) < 0 || Number(newDebt.interestRate) > 100 || Number(newDebt.minimumPayment || 0) < 0) {
      const invalid: Record<string, string> = {};
      if (!newDebt.name.trim()) invalid.debtName = fieldMessages.debtName;
      if (Number(newDebt.balance) <= 0) invalid.balance = fieldMessages.balance;
      if (Number(newDebt.interestRate) < 0 || Number(newDebt.interestRate) > 100) invalid.interestRate = fieldMessages.interestRate;
      if (Number(newDebt.minimumPayment || 0) < 0) invalid.minimumPayment = fieldMessages.minimumPayment;
      setFieldErrors((current) => ({ ...current, ...invalid }));
      const firstId = Object.keys(invalid)[0];
      if (firstId) document.getElementById(firstId)?.focus();
      shake(addFormShake);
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
    setFieldErrors(({ editName, editBalance, editRate, editMinimum, ...rest }) => rest);
    setEditingDebt(debt);
    setIsEditDialogOpen(true);
  };

  const strategyName = strategy === 'avalanche' ? 'Avalanche' : 'Snowball';
  const firstDebt = results.debts[0];
  const arrive = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.22, ease } };

  const fieldError = (id: string) => (
    <p id={`${id}-message`} className="min-h-5 text-xs leading-5 text-destructive">{fieldErrors[id] ?? ''}</p>
  );

  return (
    <div className="min-h-dvh bg-background pb-20 md:pb-0">
      <Header />
      <PageTransition>
        <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-16">
          <div className="mb-7 flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">Debt payoff planner</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Compare payoff order, understand the interest cost, and see how your balance changes month by month.</p>
            </div>
            <p className="max-w-xs text-xs leading-5 text-muted-foreground">Estimates use the rates and minimums you enter. Your lender’s terms may differ.</p>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {isLoading ? (
              <motion.div key="loading" {...arrive} aria-busy="true">
                <p role="status" className="sr-only">Loading your saved debts…</p>
                <LedgerSkeleton />
              </motion.div>
            ) : error ? (
              <motion.div key="error" {...arrive} className="max-w-xl border-l-2 border-destructive py-2 pl-5">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground"><AlertCircle className="h-5 w-5 text-destructive" aria-hidden="true" />Your debts couldn’t be loaded</h2>
                <p className="mt-2 text-sm text-muted-foreground">Check the connection and retry. Your saved data has not been changed.</p>
                <Button type="button" className={`mt-5 ${pressable}`} variant="outline" onClick={() => queryClient.invalidateQueries({ queryKey: ['debts'] })}><RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />Retry</Button>
              </motion.div>
            ) : (
              <motion.div key="content" {...arrive} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
                <div className="min-w-0">
                  <AnimatePresence mode="wait" initial={false}>
                    {debts.length === 0 ? (
                      <motion.section key="empty" {...arrive} aria-labelledby="empty-title" className="rounded-xl bg-secondary px-6 py-10 sm:px-8">
                        <h2 id="empty-title" className="text-lg font-semibold text-foreground">Start with one balance</h2>
                        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">Add your debt details to compare payoff methods and see a month-by-month estimate.</p>
                        <Button asChild className={`mt-5 ${pressable}`}><a href="#add-debt" onClick={() => window.setTimeout(() => document.getElementById('debtName')?.focus(), 0)}>Add a balance</a></Button>
                      </motion.section>
                    ) : (
                      <motion.div key="plan" {...arrive} className="space-y-8">
                        <section aria-labelledby="plan-title">
                          {results.paidOff ? (
                            <>
                              <h2 id="plan-title" className="font-display text-xl font-semibold tracking-[-0.035em] text-foreground tabular-nums sm:text-2xl">Debt-free in {formatDuration(results.totalMonths)} with {strategyName}</h2>
                              {firstDebt && (
                                <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                                  Next step: {extraPayment > 0 ? <>put the extra <span className="tabular-nums text-foreground">{formatRupees(extraPayment)}</span> toward </> : <>pay every minimum, and send anything left over to </>}<span className="font-medium text-foreground">{firstDebt.name}</span> first. <a href="#extraPayment" className="rounded-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">Try a different extra amount</a>
                                </p>
                              )}
                            </>
                          ) : (
                            <>
                              <h2 id="plan-title" className="font-display text-xl font-semibold tracking-[-0.035em] text-foreground sm:text-2xl">{strategyName} plan</h2>
                              <p role="status" className="mt-3 max-w-2xl border-l-2 border-destructive pl-4 text-sm leading-6 text-foreground">At these payment amounts, at least one balance is not shrinking. Increase its minimum or the extra monthly amount to see a payoff date.</p>
                            </>
                          )}

                          <dl className="mt-6 grid grid-cols-1 divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                            <Summary value={formatRupees(results.totalDebt)} label="Total balance" />
                            <Summary value={results.paidOff ? formatDuration(results.totalMonths) : 'Not declining'} label="Estimated payoff" />
                            <Summary value={formatRupees(results.totalInterest)} label="Estimated interest" />
                          </dl>
                        </section>

                        <section aria-labelledby="ledger-title">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                            <h2 id="ledger-title" className="text-lg font-semibold text-foreground">Your debts</h2>
                            <p className="text-sm text-muted-foreground">Priority follows the selected strategy. Edit details to update the chart.</p>
                          </div>
                          <table className="mt-3 w-full text-sm">
                            <caption className="sr-only">Debts in {strategyName} payoff order</caption>
                            <thead className="hidden border-b border-border text-left text-xs text-muted-foreground sm:table-header-group">
                              <tr>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 font-medium">Order</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 font-medium">Debt</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-medium">APR</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-medium">Minimum</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-medium">Balance</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-medium">Cleared</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-medium">Interest</th>
                                <th scope="col" className="py-2"><span className="sr-only">Actions</span></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                              {results.debts.map((debt, index) => {
                                const savedDebt = debts.find((item) => item.id === debt.id);
                                if (!savedDebt) return null;
                                return (
                                  <tr key={debt.id} className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 py-4 tabular-nums sm:table-row sm:py-0">
                                    <td className="text-muted-foreground sm:py-3 sm:pr-3">{index + 1}</td>
                                    <th scope="row" className="min-w-0 truncate text-left font-semibold text-foreground sm:max-w-[16rem] sm:py-3 sm:pr-3">{debt.name}</th>
                                    <td className="text-right sm:hidden">
                                      <span className="font-semibold text-foreground">{formatRupees(debt.balance)}</span>
                                    </td>
                                    <td className="col-start-2 col-end-4 text-xs text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-sm sm:text-foreground"><span className="sm:hidden">APR </span>{debt.interestRate}%</td>
                                    <td className="col-start-2 col-end-4 text-xs text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-sm sm:text-foreground">{debt.minimumPayment ? <><span className="sm:hidden">Minimum </span>{formatRupees(debt.minimumPayment)}<span className="text-muted-foreground">/mo</span></> : 'No minimum entered'}</td>
                                    <td className="hidden text-right font-semibold text-foreground sm:table-cell sm:py-3 sm:pr-3">{formatRupees(debt.balance)}</td>
                                    <td className="col-start-2 col-end-4 text-xs text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-sm sm:text-foreground">{debt.payoffMonth ? <><span className="sm:hidden">Cleared in </span>month {debt.payoffMonth}</> : 'No payoff date yet'}</td>
                                    <td className="col-start-2 col-end-4 text-xs text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-sm sm:text-foreground">{formatRupees(debt.interestAccrued)}<span className="sm:hidden"> interest</span></td>
                                    <td className="col-start-2 col-end-4 pt-2 sm:table-cell sm:py-3 sm:pt-3 sm:text-right">
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button type="button" variant="outline" size="sm" className={pressable} aria-label={`Options for ${debt.name}`}>Options</Button></DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem onClick={() => openEdit(savedDebt)}>Edit debt</DropdownMenuItem>
                                          <DropdownMenuItem className="text-destructive" onClick={() => void removeDebt(debt.id)}>Remove debt</DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </section>

                        <section aria-labelledby="chart-title" className="border-t border-border pt-6">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                              <h2 id="chart-title" className="text-lg font-semibold text-foreground">Balance over time</h2>
                              <p className="mt-1 text-sm text-muted-foreground">{strategyName} estimate in monthly steps</p>
                            </div>
                            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                              <span className="flex items-center gap-2"><span className="h-0.5 w-4 bg-primary" aria-hidden="true" />Remaining balance</span>
                              <span className="flex items-center gap-2"><span className="h-0.5 w-4 bg-muted-foreground" aria-hidden="true" />Total paid</span>
                            </div>
                          </div>
                          <div className="mt-5 h-64 w-full sm:h-80" role="group" aria-label={`Debt payoff projection over ${results.totalMonths} months`}>
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart data={results.schedule} accessibilityLayer margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                                <XAxis dataKey="month" tickFormatter={(month) => month === 0 ? 'Now' : month % 12 === 0 ? `${month / 12}y` : ''} interval={0} stroke="hsl(var(--border))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                                <YAxis width={68} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} stroke="hsl(var(--border))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                                <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(month) => month === 0 ? 'Today' : `Month ${month}`} contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 8, color: 'hsl(var(--popover-foreground))', fontVariantNumeric: 'tabular-nums' }} />
                                <Area type="monotone" dataKey="remainingBalance" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.08} strokeWidth={2} name="Remaining balance" isAnimationActive={!reduceMotion} />
                                <Line type="monotone" dataKey="totalPaid" stroke="hsl(var(--muted-foreground))" strokeWidth={2} dot={false} name="Total paid" isAnimationActive={!reduceMotion} />
                              </AreaChart>
                            </ResponsiveContainer>
                          </div>
                          <p className="mt-2 text-xs leading-5 text-muted-foreground">Estimates compound interest monthly and assume each minimum payment remains unchanged. This is a planning tool, not lender advice.</p>
                        </section>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <aside className="space-y-8">
                  <section aria-labelledby="order-title">
                    <h2 id="order-title" className="text-lg font-semibold text-foreground">Choose a payoff order</h2>
                    <div role="group" aria-labelledby="order-title" className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1">
                      <button type="button" aria-pressed={strategy === 'avalanche'} aria-describedby="strategy-help" onClick={() => setStrategy('avalanche')} className={`h-10 whitespace-nowrap rounded-lg text-sm font-semibold ${pressable} ${strategy === 'avalanche' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Avalanche</button>
                      <button type="button" aria-pressed={strategy === 'snowball'} aria-describedby="strategy-help" onClick={() => setStrategy('snowball')} className={`h-10 whitespace-nowrap rounded-lg text-sm font-semibold ${pressable} ${strategy === 'snowball' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Snowball</button>
                    </div>
                    <p id="strategy-help" className="mt-2 min-h-10 text-sm leading-5 text-muted-foreground">{strategy === 'avalanche' ? 'Highest interest first. Usually lowers total interest.' : 'Smallest balance first. Clears accounts sooner.'}</p>
                    <div className="mt-4 space-y-2">
                      <Label htmlFor="extraPayment">Extra amount each month (₹)</Label>
                      <Input id="extraPayment" type="number" inputMode="decimal" min="0" step="100" className={fieldClass} aria-describedby="extraPayment-help" value={extraPayment} onChange={(event) => setExtraPayment(Math.max(0, Number(event.target.value) || 0))} />
                      <p id="extraPayment-help" className="text-xs leading-5 text-muted-foreground">Added to your minimum payments and rolled forward as balances clear.</p>
                    </div>
                  </section>

                  <section id="add-debt" aria-labelledby="add-title" className="scroll-mt-24 rounded-xl border border-border p-5">
                    <h2 id="add-title" className="text-lg font-semibold text-foreground">Add a balance</h2>
                    <p className="mt-1 text-sm text-muted-foreground">Saved privately to your account</p>
                    <motion.form animate={addFormShake} className="mt-4 space-y-1" onSubmit={addDebt}>
                      <div className="space-y-2"><Label htmlFor="debtName">Debt name</Label><Input id="debtName" maxLength={100} required disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.debtName)} aria-describedby="debtName-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.name} onChange={(event) => { clearError('debtName'); setNewDebt({ ...newDebt, name: event.target.value }); }} placeholder="Credit card" />{fieldError('debtName')}</div>
                      <div className="space-y-2 pb-6"><Label htmlFor="debtType">Type</Label><Select disabled={createDebt.isPending} value={newDebt.type} onValueChange={(type) => setNewDebt({ ...newDebt, type })}><SelectTrigger id="debtType" className="h-10 focus-visible:ring-2 focus-visible:ring-ring"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="credit_card">Credit card</SelectItem><SelectItem value="student_loan">Student loan</SelectItem><SelectItem value="personal_loan">Personal loan</SelectItem><SelectItem value="auto_loan">Auto loan</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2"><Label htmlFor="balance">Balance (₹)</Label><Input id="balance" type="number" inputMode="decimal" min="0.01" step="0.01" required disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.balance)} aria-describedby="balance-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.balance} onChange={(event) => { clearError('balance'); setNewDebt({ ...newDebt, balance: event.target.value }); }} />{fieldError('balance')}</div>
                        <div className="space-y-2"><Label htmlFor="interestRate">APR (%)</Label><Input id="interestRate" type="number" inputMode="decimal" min="0" max="100" step="0.01" required disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.interestRate)} aria-describedby="interestRate-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.interestRate} onChange={(event) => { clearError('interestRate'); setNewDebt({ ...newDebt, interestRate: event.target.value }); }} />{fieldError('interestRate')}</div>
                      </div>
                      <div className="space-y-2"><Label htmlFor="minimumPayment">Minimum monthly payment (₹)</Label><Input id="minimumPayment" type="number" inputMode="decimal" min="0" step="0.01" disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.minimumPayment)} aria-describedby="minimumPayment-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.minimumPayment} onChange={(event) => { clearError('minimumPayment'); setNewDebt({ ...newDebt, minimumPayment: event.target.value }); }} />{fieldError('minimumPayment')}</div>
                      <Button className="w-full transition-[color,background-color,border-color,transform] duration-[120ms] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]" type="submit" disabled={createDebt.isPending}>{createDebt.isPending ? 'Saving…' : 'Save debt'}</Button>
                    </motion.form>
                  </section>
                </aside>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </PageTransition>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit debt details</DialogTitle><DialogDescription>Update the saved balance and payment amounts.</DialogDescription></DialogHeader>
          {editingDebt && <motion.form animate={editFormShake} className="space-y-1" onSubmit={saveDebt}>
            <div className="space-y-2"><Label htmlFor="editName">Debt name</Label><Input id="editName" required maxLength={100} disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editName)} aria-describedby="editName-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.name} onChange={(event) => { clearError('editName'); setEditingDebt({ ...editingDebt, name: event.target.value }); }} />{fieldError('editName')}</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="editBalance">Balance (₹)</Label><Input id="editBalance" type="number" min="0" step="0.01" required disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editBalance)} aria-describedby="editBalance-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.balance} onChange={(event) => { clearError('editBalance'); setEditingDebt({ ...editingDebt, balance: Number(event.target.value) }); }} />{fieldError('editBalance')}</div>
              <div className="space-y-2"><Label htmlFor="editRate">APR (%)</Label><Input id="editRate" type="number" min="0" max="100" step="0.01" required disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editRate)} aria-describedby="editRate-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.interest_rate} onChange={(event) => { clearError('editRate'); setEditingDebt({ ...editingDebt, interest_rate: Number(event.target.value) }); }} />{fieldError('editRate')}</div>
            </div>
            <div className="space-y-2"><Label htmlFor="editMinimum">Minimum monthly payment (₹)</Label><Input id="editMinimum" type="number" min="0" step="0.01" disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editMinimum)} aria-describedby="editMinimum-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.minimum_payment ?? 0} onChange={(event) => { clearError('editMinimum'); setEditingDebt({ ...editingDebt, minimum_payment: Number(event.target.value) }); }} />{fieldError('editMinimum')}</div>
            <Button className={`w-full ${pressable}`} type="submit" disabled={updateDebt.isPending}>{updateDebt.isPending ? 'Saving…' : 'Save changes'}</Button>
          </motion.form>}
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
};

function Summary({ value, label }: { value: string; label: string }) {
  return (
    <div className="py-4 sm:px-5 sm:first:pl-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 truncate font-display text-xl font-semibold tabular-nums text-foreground">{value}</dd>
    </div>
  );
}

function LedgerSkeleton() {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12" aria-hidden="true">
      <div className="space-y-6">
        <div className="h-7 w-64 rounded-md bg-muted" />
        <div className="grid grid-cols-1 divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[0, 1, 2].map((item) => (
            <div key={item} className="space-y-2 py-4 sm:px-5 sm:first:pl-0"><div className="h-4 w-24 rounded bg-muted" /><div className="h-6 w-32 rounded bg-muted" /></div>
          ))}
        </div>
        <div className="divide-y divide-border">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-4 py-4"><div className="h-4 w-6 rounded bg-muted" /><div className="h-4 flex-1 rounded bg-muted" /><div className="h-4 w-20 rounded bg-muted" /><div className="h-8 w-20 rounded-md bg-muted" /></div>
          ))}
        </div>
      </div>
      <div className="h-80 rounded-xl bg-secondary" />
    </div>
  );
}

export default DebtAdvisor;
