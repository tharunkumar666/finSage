import { useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { AlertCircle, MoreVertical, Plus, RefreshCw } from 'lucide-react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { AmountField } from '@/components/ui/amount-field';
import { AnimatedFigure } from '@/components/ui/animated-figure';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ConfirmRemoveDialog from '@/components/ConfirmRemoveDialog';
import PageTransition from '@/components/PageTransition';
import { useDebts, useCreateDebt, useUpdateDebt, useDeleteDebt } from '@/hooks/useDebts';
import { useDebtPlan, type DebtPlan } from '@/hooks/useDebtPlan';
import { useOpenOnArrival } from '@/hooks/useOpenOnArrival';
import { useToast } from '@/hooks/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { calculatePayoffPlan, type PayoffStrategy } from '@/lib/payoffPlan';
import type { Debt } from '@/types';

type DebtDraft = { name: string; balance: string; minimumPayment: string; interestRate: string; type: string; dueDay: string };
const emptyDraft: DebtDraft = { name: '', balance: '', minimumPayment: '', interestRate: '', type: 'credit_card', dueDay: '' };
const formatRupees = (value: number) => `₹${Math.round(value).toLocaleString('en-IN')}`;
const formatDuration = (months: number) => `${Math.floor(Math.round(months) / 12)}y ${Math.round(months) % 12}m`;

/* Field messages, keyed by input id. Shown in the reserved line under each field after a failed submit. */
const fieldMessages: Record<string, string> = {
  debtName: 'Enter a name for this debt.',
  balance: 'Enter a balance above ₹0.',
  interestRate: 'Enter a rate from 0 to 100%.',
  minimumPayment: 'Enter ₹0 or more.',
  dueDay: 'Enter a day from 1 to 31, or leave it empty.',
  editDueDay: 'Enter a day from 1 to 31, or leave it empty.',
  editName: 'Enter a name for this debt.',
  editBalance: 'Enter a balance of ₹0 or more.',
  editRate: 'Enter a rate from 0 to 100%.',
  editMinimum: 'Enter ₹0 or more.',
};

/* Figures in a field are set in Plex Mono, like every other figure. */
const fieldClass = 'font-figure';
const segKey = 'h-11 min-w-11 whitespace-nowrap rounded-control px-4 text-sm transition-[background-color,color,transform] duration-short ease-dose active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const segOn = 'bg-signal-soft font-medium text-signal-on-soft';
const segOff = 'text-muted-foreground hover:bg-background hover:text-foreground';
const ease = [0.16, 1, 0.3, 1] as const;

const DebtAdvisor = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: debts = [], isLoading, error } = useDebts();
  const createDebt = useCreateDebt();
  const updateDebt = useUpdateDebt();
  const deleteDebt = useDeleteDebt();
  const { saved: savedPlan, save: savePlan } = useDebtPlan();
  // Choices made in this visit; until then the saved plan applies.
  const [draftPlan, setDraftPlan] = useState<DebtPlan | null>(null);
  const { strategy, extraPayment }: DebtPlan = draftPlan ?? savedPlan.data ?? { strategy: 'avalanche', extraPayment: 200 };
  const setStrategy = (next: PayoffStrategy) => setDraftPlan({ strategy: next, extraPayment });
  const setExtraPayment = (next: number) => setDraftPlan({ strategy, extraPayment: next });
  const planIsSaved = savedPlan.data?.strategy === strategy && savedPlan.data.extraPayment === extraPayment;
  const [newDebt, setNewDebt] = useState<DebtDraft>(emptyDraft);
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  useOpenOnArrival(setIsAddDialogOpen);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [removing, setRemoving] = useState<Debt | null>(null);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const reduceMotion = useReducedMotion();
  const addFormShake = useAnimationControls();
  const editFormShake = useAnimationControls();

  // The chosen plan, beside what happens when only the minimums are paid.
  const { results, minimums, chart } = useMemo(() => {
    const inputs = debts.map((debt) => ({
      id: debt.id,
      name: debt.name,
      balance: Number(debt.balance),
      interestRate: Number(debt.interest_rate),
      minimumPayment: Number(debt.minimum_payment ?? 0),
    }));
    const results = calculatePayoffPlan(inputs, extraPayment, strategy);
    const minimums = calculatePayoffPlan(inputs, 0, strategy);
    // Minimums that never clear a debt would stretch the chart forever, so it stops at twice the plan's own length.
    const months = Math.max(results.totalMonths, Math.min(minimums.totalMonths, results.totalMonths * 2));
    const chart = Array.from({ length: Math.min(months, 600) + 1 }, (_, month) => ({
      month,
      plan: results.schedule[month]?.remainingBalance ?? (results.paidOff ? 0 : undefined),
      minimums: minimums.schedule[month]?.remainingBalance ?? (minimums.paidOff ? 0 : undefined),
    }));
    return { results, minimums, chart };
  }, [debts, extraPayment, strategy]);
  const interestSaved = minimums.paidOff && results.paidOff ? Math.max(0, minimums.totalInterest - results.totalInterest) : null;
  const monthsSaved = minimums.totalMonths - results.totalMonths;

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
      return;
    }
    try {
      await createDebt.mutateAsync({
        name: newDebt.name.trim(),
        type: newDebt.type,
        balance: Number(newDebt.balance),
        interest_rate: Number(newDebt.interestRate),
        minimum_payment: Number(newDebt.minimumPayment || 0),
        due_day: newDebt.dueDay ? Number(newDebt.dueDay) : null,
      });
      setNewDebt(emptyDraft);
      setIsAddDialogOpen(false);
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
        due_day: editingDebt.due_day || null,
      });
      setIsEditDialogOpen(false);
      setEditingDebt(null);
      toast({ title: 'Debt updated', description: 'Your payoff schedule has been recalculated.' });
    } catch {
      toast({ title: 'Could not update debt', description: 'Check the values and try again.', variant: 'destructive' });
    }
  };

  const removeDebt = async () => {
    if (!removing) return;
    try {
      await deleteDebt.mutateAsync(removing.id);
      setIsRemoveOpen(false);
      toast({ title: 'Debt removed', description: 'The payoff plan has been recalculated.' });
    } catch {
      toast({ title: 'Could not remove debt', description: 'Check your connection and try again.', variant: 'destructive' });
    }
  };

  const keepPlan = async () => {
    try {
      await savePlan.mutateAsync({ strategy, extraPayment });
      setDraftPlan(null);
      toast({ title: 'Plan saved', description: 'It will be here next time you open this page.' });
    } catch {
      toast({ title: 'Plan not saved', description: 'Check your connection and try again.', variant: 'destructive' });
    }
  };

  const openEdit = (debt: Debt) => {
    setFieldErrors(({ editName, editBalance, editRate, editMinimum, editDueDay, ...rest }) => rest);
    setEditingDebt(debt);
    setIsEditDialogOpen(true);
  };

  const strategyName = strategy === 'avalanche' ? 'Avalanche' : 'Snowball';
  const firstDebt = results.debts[0];
  const arrive = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.22, ease } };

  /* The reserved line under each field keeps its aria-describedby target; after a failed submit it carries FieldError. */
  const fieldError = (id: string) => (
    fieldErrors[id]
      ? <FieldError id={`${id}-message`}>{fieldErrors[id]}</FieldError>
      : <p id={`${id}-message`} className="min-h-5" />
  );

  return (
    <div className="min-h-dvh bg-background">
      <Header />
      <PageTransition>
        <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
          <div className="mb-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl text-foreground sm:text-4xl">Debt payoff planner</h1>
              <p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground">Compare payoff order, understand the interest cost, and see how your balance changes month by month.</p>
              <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Estimates use the rates and minimums you enter. Your lender’s terms may differ.</p>
            </div>
            {debts.length > 0 && <Button type="button" className="w-full shrink-0 sm:w-auto" onClick={() => setIsAddDialogOpen(true)}><Plus className="h-4 w-4" aria-hidden="true" />Add debt</Button>}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {isLoading || savedPlan.isLoading ? (
              <motion.div key="loading" {...arrive} aria-busy="true">
                <p role="status" className="sr-only">Loading your saved debts…</p>
                <LedgerSkeleton />
              </motion.div>
            ) : error ? (
              <motion.div key="error" {...arrive} className="max-w-xl rounded-card border border-border bg-card px-6 py-6">
                <h2 className="flex items-center gap-2 text-xl text-foreground"><AlertCircle className="h-5 w-5 shrink-0 text-error" aria-hidden="true" /><span><span className="text-error">Error:</span> your debts couldn’t be loaded</span></h2>
                <p className="mt-3 text-sm text-muted-foreground">Check the connection and retry. Your saved data has not been changed.</p>
                <Button type="button" className="mt-5" variant="secondary" onClick={() => queryClient.invalidateQueries({ queryKey: ['debts'] })}><RefreshCw className="h-4 w-4" aria-hidden="true" />Retry</Button>
              </motion.div>
            ) : (
              <motion.div key="content" {...arrive} className={`grid grid-cols-1 items-start gap-10 ${debts.length ? 'xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-14' : ''}`}>
                {/* Below xl the wrappers step aside, so the payoff order can sit right after the plan it changes. */}
                <div className="contents min-w-0 xl:block">
                  <AnimatePresence mode="wait" initial={false}>
                    {debts.length === 0 ? (
                      <motion.section key="empty" {...arrive} aria-labelledby="empty-title" className="dose-plastic dose-plastic--debt px-6 py-10 sm:px-10 sm:py-12">
                        <h2 id="empty-title" className="text-2xl text-foreground">Start with one balance</h2>
                        <p className="mt-3 max-w-md text-base leading-7 text-foreground/80">Add your debt details to compare payoff methods and see a month-by-month estimate.</p>
                        <Button type="button" className="mt-6" onClick={() => setIsAddDialogOpen(true)}>Add debt</Button>
                      </motion.section>
                    ) : (
                      <motion.div key="plan" {...arrive} className="contents xl:block xl:space-y-10">
                        <section aria-labelledby="plan-title" className="order-1 min-w-0">
                          {/* The plan on its debt tray: headline left, the pharmacy label naming the next step right */}
                          <div className="dose-plastic dose-plastic--debt grid gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_17rem] md:items-center">
                            <div className="min-w-0">
                              {results.paidOff ? (
                                <>
                                  <h2 id="plan-title" className="text-2xl text-foreground sm:text-3xl">Debt-free in <AnimatedFigure value={results.totalMonths} format={formatDuration} duration={300} still /> with {strategyName}</h2>
                                  {firstDebt && (
                                    <p className="mt-3 max-w-2xl text-base leading-7 text-foreground/80">
                                      Next step: {extraPayment > 0 ? <>put the extra <span className="font-figure text-foreground">{formatRupees(extraPayment)}</span> toward </> : <>pay every minimum, and send anything left over to </>}<span className="font-medium text-foreground">{firstDebt.name}</span> first. <a href="#extraPayment" className="rounded-sm font-medium text-foreground underline decoration-foreground/40 underline-offset-4 transition-[text-decoration-color] duration-micro hover:decoration-signal hover:decoration-2">Try a different extra amount</a>
                                    </p>
                                  )}
                                </>
                              ) : (
                                <>
                                  <h2 id="plan-title" className="text-2xl text-foreground sm:text-3xl">{strategyName} plan</h2>
                                  <p role="status" className="mt-3 flex max-w-2xl items-start gap-2 rounded-control bg-card px-4 py-3 text-sm leading-6 text-foreground">
                                    <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                                    <span>At these payment amounts, at least one balance is not shrinking. Increase its minimum or the extra monthly amount to see a payoff date.</span>
                                  </p>
                                </>
                              )}
                            </div>

                            {firstDebt && (
                              <div className="dose-label border border-border px-4 pt-3 shadow-none">
                                <div className="flex justify-between gap-3 border-b border-border pb-2 text-sm text-muted-foreground"><span>Debt plan</span><span>{strategyName}</span></div>
                                <p className="mt-3 text-sm text-muted-foreground">Pay first</p>
                                <p className="mt-1 truncate text-xl font-medium text-foreground">{firstDebt.name}</p>
                                <p className="mt-1 pb-3 font-body text-sm leading-5 text-muted-foreground">{strategy === 'avalanche' ? 'Highest interest first. Usually lowers total interest.' : 'Smallest balance first. Clears accounts sooner.'}</p>
                                <div className="dose-label__stub -mx-4 flex items-baseline justify-between gap-3 px-4 py-3 text-sm">
                                  <span className="text-muted-foreground">{results.paidOff ? 'Debt-free in' : 'Payoff'}</span>
                                  <span className="font-medium text-foreground">{results.paidOff ? formatDuration(results.totalMonths) : 'No payoff date yet'}</span>
                                </div>
                              </div>
                            )}
                          </div>

                          <dl className="mt-6 grid grid-cols-2 border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-border">
                            <Summary value={formatRupees(results.totalDebt)} label="Total balance" className="max-sm:col-span-2 max-sm:border-b max-sm:border-border" />
                            <Summary value={results.paidOff ? <AnimatedFigure value={results.totalMonths} format={formatDuration} duration={300} still /> : 'Not declining'} label="Estimated payoff" />
                            <Summary value={<AnimatedFigure value={results.totalInterest} format={formatRupees} duration={300} still />} label="Estimated interest" />
                          </dl>
                        </section>

                        <section aria-labelledby="ledger-title" className="order-3 min-w-0">
                          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                            <h2 id="ledger-title" className="text-xl text-foreground">Your debts</h2>
                            <p className="text-sm text-muted-foreground">Priority follows the selected strategy. Edit details to update the chart.</p>
                          </div>
                          <table className="mt-4 w-full text-sm">
                            <caption className="sr-only">Debts in {strategyName} payoff order</caption>
                            <thead className="hidden border-b border-border text-left text-sm text-muted-foreground sm:table-header-group">
                              <tr>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 font-normal">Order</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 font-normal">Debt</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-normal">APR</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-normal">Minimum</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-normal">Balance</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-normal">Cleared</th>
                                <th scope="col" className="whitespace-nowrap py-2 pr-3 text-right font-normal">Interest</th>
                                <th scope="col" className="py-2"><span className="sr-only">Actions</span></th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border border-b border-border">
                              {results.debts.map((debt, index) => {
                                const savedDebt = debts.find((item) => item.id === debt.id);
                                if (!savedDebt) return null;
                                return (
                                  <motion.tr key={debt.id} layout={reduceMotion ? false : 'position'} transition={{ duration: 0.3, ease }} className="grid grid-cols-[2rem_minmax(0,1fr)_auto_auto] items-start gap-x-3 gap-y-1 py-4 sm:table-row sm:py-0">
                                    <td className="font-figure text-muted-foreground sm:py-3 sm:pr-3">{index + 1}</td>
                                    <th scope="row" className="min-w-0 truncate text-left font-medium text-foreground sm:max-w-[16rem] sm:py-3 sm:pr-3">{debt.name}</th>
                                    <td className="text-right sm:hidden">
                                      <span className="font-figure font-medium text-foreground">{formatRupees(debt.balance)}</span>
                                    </td>
                                    <td className="col-start-2 col-end-4 text-sm text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-foreground"><span className="sm:hidden">APR </span><span className="font-figure">{debt.interestRate}%</span></td>
                                    <td className="col-start-2 col-end-4 text-sm text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-foreground">{debt.minimumPayment ? <><span className="sm:hidden">Minimum </span><span className="font-figure">{formatRupees(debt.minimumPayment)}</span><span className="text-muted-foreground">/mo</span></> : 'No minimum entered'}</td>
                                    <td className="hidden text-right font-figure font-medium text-foreground sm:table-cell sm:py-3 sm:pr-3">{formatRupees(debt.balance)}</td>
                                    <td className="col-start-2 col-end-4 text-sm text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-foreground">{debt.payoffMonth ? <><span className="sm:hidden">Cleared in </span>month <span className="font-figure">{debt.payoffMonth}</span></> : 'No payoff date yet'}</td>
                                    <td className="col-start-2 col-end-4 text-sm text-muted-foreground sm:table-cell sm:py-3 sm:pr-3 sm:text-right sm:text-foreground"><span className="font-figure">{formatRupees(debt.interestAccrued)}</span><span className="sm:hidden"> interest</span></td>
                                    <td className="col-start-4 row-start-1 -my-3 sm:table-cell sm:py-1.5 sm:text-right">
                                      <DropdownMenu>
                                        <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Options for ${debt.name}`}><MoreVertical className="h-4 w-4" aria-hidden="true" /></Button></DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                          <DropdownMenuItem onClick={() => openEdit(savedDebt)}>Edit debt</DropdownMenuItem>
                                          <DropdownMenuItem className="text-error focus:text-error" onClick={() => { setRemoving(savedDebt); setIsRemoveOpen(true); }}>Remove debt…</DropdownMenuItem>
                                        </DropdownMenuContent>
                                      </DropdownMenu>
                                    </td>
                                  </motion.tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </section>

                        <section aria-labelledby="chart-title" className="order-4 min-w-0 border-t border-border pt-8">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                              <h2 id="chart-title" className="text-xl text-foreground">Balance over time</h2>
                              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                                {extraPayment === 0 ? 'Add an extra amount to see how much sooner you could finish.'
                                  : interestSaved === null ? results.paidOff ? 'Your minimum payments alone would not clear this debt.' : 'This plan does not clear the debt yet.'
                                  : <>Paying <span className="font-figure text-foreground">{formatRupees(extraPayment)}</span> extra saves about <span className="font-figure text-foreground"><AnimatedFigure value={interestSaved} format={formatRupees} duration={300} still /></span> in interest{monthsSaved > 0 && <> and <span className="font-figure text-foreground">{monthsSaved}</span> {monthsSaved === 1 ? 'month' : 'months'}</>}.</>}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                              <span className="flex items-center gap-2"><span className="h-1 w-5 rounded-pill bg-data-debt" aria-hidden="true" />Your plan</span>
                              <span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-muted-foreground" aria-hidden="true" />Minimums only</span>
                            </div>
                          </div>
                          <div className="mt-6 h-64 w-full sm:h-80" role="group" aria-label={`Balance over time. Your plan ${results.paidOff ? `clears the debt in ${results.totalMonths} months` : 'does not clear the debt'}; minimum payments alone ${minimums.paidOff ? `take ${minimums.totalMonths} months` : 'do not clear it'}.`}>
                            <ResponsiveContainer width="100%" height="100%">
                              <ComposedChart data={chart} accessibilityLayer margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
                                <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
                                <XAxis dataKey="month" tickFormatter={(month) => month === 0 ? 'Now' : month % 12 === 0 ? `${month / 12}y` : ''} interval={0} stroke="hsl(var(--border))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                                <YAxis width={68} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN', { notation: 'compact' })}`} stroke="hsl(var(--border))" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                                <Tooltip formatter={(value: number) => formatRupees(value)} labelFormatter={(month) => month === 0 ? 'Today' : `Month ${month}`} contentStyle={{ background: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius-card)', color: 'hsl(var(--popover-foreground))', fontFamily: 'var(--font-figure)', fontVariantNumeric: 'tabular-nums' }} />
                                <Area type="monotone" dataKey="plan" stroke="var(--d-debt)" fill="var(--d-debt)" fillOpacity={0.28} strokeWidth={2.5} name="Your plan" isAnimationActive={!reduceMotion} animationDuration={300} />
                                <Line type="monotone" dataKey="minimums" stroke="hsl(var(--muted-foreground))" strokeWidth={2} strokeDasharray="4 4" dot={false} name="Minimums only" isAnimationActive={!reduceMotion} animationDuration={300} />
                              </ComposedChart>
                            </ResponsiveContainer>
                          </div>
                          <p className="mt-3 text-sm leading-6 text-muted-foreground">Estimates compound interest monthly and assume each minimum payment remains unchanged. This is a planning tool, not lender advice.</p>
                        </section>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {debts.length > 0 && <aside className="order-2 min-w-0 xl:order-none">
                  <section aria-labelledby="order-title">
                    <h2 id="order-title" className="text-xl text-foreground">Choose a payoff order</h2>
                    <div role="group" aria-labelledby="order-title" className="mt-4 grid grid-cols-2 gap-1 rounded-[calc(var(--radius-input)+4px)] bg-muted p-1">
                      <button type="button" aria-pressed={strategy === 'avalanche'} aria-describedby="strategy-help" onClick={() => setStrategy('avalanche')} className={`${segKey} ${strategy === 'avalanche' ? segOn : segOff}`}>Avalanche</button>
                      <button type="button" aria-pressed={strategy === 'snowball'} aria-describedby="strategy-help" onClick={() => setStrategy('snowball')} className={`${segKey} ${strategy === 'snowball' ? segOn : segOff}`}>Snowball</button>
                    </div>
                    <p id="strategy-help" className="mt-2 min-h-10 text-sm leading-5 text-muted-foreground">{strategy === 'avalanche' ? 'Highest interest first. Usually lowers total interest.' : 'Smallest balance first. Clears accounts sooner.'}</p>
                    <div className="mt-4 scroll-mt-24">
                      <AmountField id="extraPayment" label="Extra each month (₹)" value={extraPayment} onChange={setExtraPayment} from={0} to={20000} step={100} max={100000000} problem="Enter ₹0 or more." say={formatRupees} help="Added to your minimum payments and rolled forward as balances clear." />
                    </div>
                    <Button type="button" className="mt-4 w-full" variant="secondary" loading={savePlan.isPending} disabled={planIsSaved} onClick={() => void keepPlan()}>
                      {planIsSaved ? 'Plan saved' : 'Save plan'}
                    </Button>
                    <p role="status" className="mt-2 min-h-5 text-sm leading-5 text-muted-foreground">
                      {savedPlan.isError ? 'Your saved plan could not be loaded. Saving now replaces it.'
                        : planIsSaved && savedPlan.data ? <>Saved <span className="font-figure">{new Date(savedPlan.data.savedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></>
                        : savedPlan.data ? 'You have changes that are not saved.'
                        : 'Save your choices to see the same plan next time.'}
                    </p>
                  </section>
                </aside>}
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </PageTransition>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent sections>
          <DialogHeader><DialogTitle>Add a debt</DialogTitle><DialogDescription>Saved privately to your account</DialogDescription></DialogHeader>
          <motion.form animate={addFormShake} className="flex min-h-0 flex-col" onSubmit={addDebt}>
            <DialogBody className="space-y-3">
              <div className="space-y-2"><Label htmlFor="debtName">Debt name</Label><Input id="debtName" maxLength={100} required disabled={createDebt.isPending} aria-invalid={Boolean(fieldErrors.debtName)} aria-describedby="debtName-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.name} onChange={(event) => { clearError('debtName'); setNewDebt({ ...newDebt, name: event.target.value }); }} placeholder="Credit card" />{fieldError('debtName')}</div>
              <div className="space-y-2 pb-5"><Label htmlFor="debtType">Type</Label><Select disabled={createDebt.isPending} value={newDebt.type} onValueChange={(type) => setNewDebt({ ...newDebt, type })}><SelectTrigger id="debtType"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="credit_card">Credit card</SelectItem><SelectItem value="student_loan">Student loan</SelectItem><SelectItem value="personal_loan">Personal loan</SelectItem><SelectItem value="auto_loan">Auto loan</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label htmlFor="balance">Balance (₹)</Label><Input id="balance" type="number" inputMode="decimal" min="0.01" step="0.01" required disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.balance)} aria-describedby="balance-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.balance} onChange={(event) => { clearError('balance'); setNewDebt({ ...newDebt, balance: event.target.value }); }} />{fieldError('balance')}</div>
                <div className="space-y-2"><Label htmlFor="interestRate">APR (%)</Label><Input id="interestRate" type="number" inputMode="decimal" min="0" max="100" step="0.01" required disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.interestRate)} aria-describedby="interestRate-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.interestRate} onChange={(event) => { clearError('interestRate'); setNewDebt({ ...newDebt, interestRate: event.target.value }); }} />{fieldError('interestRate')}</div>
              </div>
              <div className="space-y-2"><Label htmlFor="minimumPayment">Minimum monthly payment (₹)</Label><Input id="minimumPayment" type="number" inputMode="decimal" min="0" step="0.01" disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.minimumPayment)} aria-describedby="minimumPayment-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.minimumPayment} onChange={(event) => { clearError('minimumPayment'); setNewDebt({ ...newDebt, minimumPayment: event.target.value }); }} />{fieldError('minimumPayment')}</div>
              <div className="space-y-2"><Label htmlFor="dueDay">Payment day of the month <span className="font-normal text-muted-foreground">(optional, for reminders)</span></Label><Input id="dueDay" type="number" inputMode="numeric" min="1" max="31" step="1" placeholder="e.g., 5" disabled={createDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.dueDay)} aria-describedby="dueDay-message" onInvalid={handleInvalid(addFormShake)} value={newDebt.dueDay} onChange={(event) => { clearError('dueDay'); setNewDebt({ ...newDebt, dueDay: event.target.value }); }} />{fieldError('dueDay')}</div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setIsAddDialogOpen(false)}>Cancel</Button>
              <Button type="submit" loading={createDebt.isPending}>{createDebt.isPending ? 'Saving…' : 'Save debt'}</Button>
            </DialogFooter>
          </motion.form>
        </DialogContent>
      </Dialog>
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent sections>
          <DialogHeader><DialogTitle>Edit debt details</DialogTitle><DialogDescription>Update the saved balance and payment amounts.</DialogDescription></DialogHeader>
          {editingDebt && <motion.form animate={editFormShake} className="flex min-h-0 flex-col" onSubmit={saveDebt}>
            <DialogBody className="space-y-3">
            <div className="space-y-2"><Label htmlFor="editName">Debt name</Label><Input id="editName" required maxLength={100} disabled={updateDebt.isPending} aria-invalid={Boolean(fieldErrors.editName)} aria-describedby="editName-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.name} onChange={(event) => { clearError('editName'); setEditingDebt({ ...editingDebt, name: event.target.value }); }} />{fieldError('editName')}</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label htmlFor="editBalance">Balance (₹)</Label><Input id="editBalance" type="number" min="0" step="0.01" required disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editBalance)} aria-describedby="editBalance-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.balance} onChange={(event) => { clearError('editBalance'); setEditingDebt({ ...editingDebt, balance: Number(event.target.value) }); }} />{fieldError('editBalance')}</div>
              <div className="space-y-2"><Label htmlFor="editRate">APR (%)</Label><Input id="editRate" type="number" min="0" max="100" step="0.01" required disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editRate)} aria-describedby="editRate-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.interest_rate} onChange={(event) => { clearError('editRate'); setEditingDebt({ ...editingDebt, interest_rate: Number(event.target.value) }); }} />{fieldError('editRate')}</div>
            </div>
            <div className="space-y-2"><Label htmlFor="editMinimum">Minimum monthly payment (₹)</Label><Input id="editMinimum" type="number" min="0" step="0.01" disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editMinimum)} aria-describedby="editMinimum-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.minimum_payment ?? 0} onChange={(event) => { clearError('editMinimum'); setEditingDebt({ ...editingDebt, minimum_payment: Number(event.target.value) }); }} />{fieldError('editMinimum')}</div>
            <div className="space-y-2"><Label htmlFor="editDueDay">Payment day of the month <span className="font-normal text-muted-foreground">(optional, for reminders)</span></Label><Input id="editDueDay" type="number" inputMode="numeric" min="1" max="31" step="1" disabled={updateDebt.isPending} className={fieldClass} aria-invalid={Boolean(fieldErrors.editDueDay)} aria-describedby="editDueDay-message" onInvalid={handleInvalid(editFormShake)} value={editingDebt.due_day ?? ''} onChange={(event) => { clearError('editDueDay'); setEditingDebt({ ...editingDebt, due_day: event.target.value ? Number(event.target.value) : null }); }} />{fieldError('editDueDay')}</div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setIsEditDialogOpen(false)}>Cancel</Button>
              <Button type="submit" loading={updateDebt.isPending}>{updateDebt.isPending ? 'Saving…' : 'Save changes'}</Button>
            </DialogFooter>
          </motion.form>}
        </DialogContent>
      </Dialog>
      <ConfirmRemoveDialog open={isRemoveOpen} onOpenChange={setIsRemoveOpen} name={removing?.name} busy={deleteDebt.isPending}
        description="It will be deleted from your payoff plan and reports. This cannot be undone, but you can add it again."
        action="Remove debt" onConfirm={() => void removeDebt()} />
      <Footer />
    </div>
  );
};

function Summary({ value, label, className = '' }: { value: ReactNode; label: string; className?: string }) {
  return (
    <div className={`min-w-0 py-4 sm:px-5 sm:first:pl-0 ${className}`}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 whitespace-nowrap font-figure text-xl font-medium text-foreground">{value}</dd>
    </div>
  );
}

/* Skeleton in the shape of the plan tray, the stat row and the ledger: still bars, cross-fading to content. */
function LedgerSkeleton() {
  return (
    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-14" aria-hidden="true">
      <div className="space-y-6">
        <div className="grid gap-6 rounded-card bg-secondary p-5 sm:p-7 md:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="space-y-3"><div className="h-8 w-72 max-w-full rounded-control bg-muted" /><div className="h-4 w-full rounded-control bg-muted" /></div>
          <div className="h-36 rounded-control bg-muted" />
        </div>
        <div className="grid grid-cols-1 divide-y divide-border border-y border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {[0, 1, 2].map((item) => (
            <div key={item} className="space-y-2 py-4 sm:px-5 sm:first:pl-0"><div className="h-4 w-24 rounded-control bg-muted" /><div className="h-6 w-32 rounded-control bg-muted" /></div>
          ))}
        </div>
        <div className="divide-y divide-border">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex items-center gap-4 py-4"><div className="h-4 w-6 rounded-control bg-muted" /><div className="h-4 flex-1 rounded-control bg-muted" /><div className="h-4 w-20 rounded-control bg-muted" /><div className="h-10 w-20 rounded-control bg-muted" /></div>
          ))}
        </div>
      </div>
      <div className="h-80 rounded-card bg-secondary" />
    </div>
  );
}

export default DebtAdvisor;
