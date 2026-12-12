
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import PageTransition from '@/components/PageTransition';
import { useCreateGoal, useDeleteGoal, useGoals, useUpdateGoal } from '@/hooks/useGoals';
import { toast } from '@/hooks/use-toast';

interface Goal {
  id: string;
  name: string;
  target: number;
  current: number;
  deadline: string;
  category: string;
  progress: number;
}

const formatRupees = (value: number) => `₹${value.toLocaleString('en-IN')}`;
const fieldClass = 'h-10 tabular-nums focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-[0.55] aria-[invalid=true]:border-destructive';
const ease = [0.16, 1, 0.3, 1] as const;

const Goals = () => {
  const { data: goalRows = [], isLoading, isError, refetch, isFetching } = useGoals();
  const createGoalMutation = useCreateGoal();
  const updateGoalMutation = useUpdateGoal();
  const deleteGoalMutation = useDeleteGoal();
  const goals: Goal[] = goalRows.map((row) => {
    const target = Number(row.target_amount) || 0;
    const current = Number(row.current_amount ?? 0);
    return {
      id: row.id,
      name: row.name,
      target,
      current,
      deadline: row.target_date ?? '',
      category: row.category ?? 'Investment',
      progress: target > 0 ? Math.round((current / target) * 100) : 0,
    };
  });
  const saveFailed = (error: Error) => toast({ title: 'Goal not saved', description: error.message, variant: 'destructive' });

  const [newGoal, setNewGoal] = useState({
    name: '',
    target: 0,
    current: 0,
    deadline: '',
    category: 'Investment'
  });

  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newGoalErrors, setNewGoalErrors] = useState<{ name?: string; target?: string }>({});
  const reduceMotion = useReducedMotion();
  const addFormShake = useAnimationControls();

  const addGoal = () => {
    if (newGoal.name && newGoal.target > 0) {
      createGoalMutation.mutate(
        { name: newGoal.name, target_amount: newGoal.target, current_amount: newGoal.current, target_date: newGoal.deadline || undefined, category: newGoal.category },
        {
          onSuccess: () => {
            setNewGoal({ name: '', target: 0, current: 0, deadline: '', category: 'Investment' });
            setIsDialogOpen(false);
          },
          onError: saveFailed,
        },
      );
    }
  };

  /* Inline feedback for the guard inside addGoal, which otherwise does nothing when a field is missing. */
  const submitNewGoal = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!(newGoal.name && newGoal.target > 0)) {
      const errors: { name?: string; target?: string } = {};
      if (!newGoal.name) errors.name = 'Enter a name for this goal.';
      if (!(newGoal.target > 0)) errors.target = 'Enter a target above ₹0.';
      setNewGoalErrors(errors);
      document.getElementById(errors.name ? 'goalName' : 'targetAmount')?.focus();
      if (!reduceMotion) void addFormShake.start({ x: [0, -6, 6, -3, 0], transition: { duration: 0.12, ease: 'linear' } });
      return;
    }
    setNewGoalErrors({});
    addGoal();
  };

  const updateGoal = (id: string, updates: Partial<Goal>) => {
    const goal = goals.find((item) => item.id === id);
    if (!goal) return;
    const next = { ...goal, ...updates };
    updateGoalMutation.mutate(
      { id, name: next.name, target_amount: next.target, current_amount: next.current, target_date: next.deadline || undefined, category: next.category },
      { onError: saveFailed },
    );
  };

  const deleteGoal = (id: string) => {
    deleteGoalMutation.mutate(id, { onError: (error) => toast({ title: 'Goal not deleted', description: error.message, variant: 'destructive' }) });
  };

  const totalGoalsAmount = goals.reduce((sum, goal) => sum + goal.target, 0);
  const totalSavedAmount = goals.reduce((sum, goal) => sum + goal.current, 0);
  const overallProgress = totalGoalsAmount > 0 ? (totalSavedAmount / totalGoalsAmount) * 100 : 0;

  const arrive = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.22, ease } };

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-0">
      <Header />

      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 sm:py-9 lg:px-16">
        <div className="mb-7 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-[-0.035em] text-foreground sm:text-3xl">Financial goals</h1>
            <p className="mt-2 text-sm text-muted-foreground">Track and achieve your financial milestones</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setNewGoalErrors({}); }}>
            <DialogTrigger asChild>
              <Button type="button" className="transition-[color,background-color,transform] duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px disabled:cursor-not-allowed disabled:opacity-[0.55]">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add goal
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add a goal</DialogTitle>
                <DialogDescription>Set a new financial goal to work towards</DialogDescription>
              </DialogHeader>
              <motion.form animate={addFormShake} onSubmit={submitNewGoal} className="space-y-1">
                <div className="space-y-2">
                  <Label htmlFor="goalName">Goal name</Label>
                  <Input
                    id="goalName"
                    className={fieldClass}
                    aria-invalid={Boolean(newGoalErrors.name)}
                    aria-describedby="goalName-message"
                    value={newGoal.name}
                    onChange={(e) => { setNewGoalErrors((current) => ({ ...current, name: undefined })); setNewGoal({...newGoal, name: e.target.value}); }}
                    placeholder="Emergency fund"
                  />
                  <p id="goalName-message" className="min-h-5 text-xs leading-5 text-destructive">{newGoalErrors.name ?? ''}</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="targetAmount">Target amount (₹)</Label>
                    <Input
                      id="targetAmount"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      aria-invalid={Boolean(newGoalErrors.target)}
                      aria-describedby="targetAmount-message"
                      value={newGoal.target || ''}
                      onChange={(e) => { setNewGoalErrors((current) => ({ ...current, target: undefined })); setNewGoal({...newGoal, target: parseInt(e.target.value) || 0}); }}
                    />
                    <p id="targetAmount-message" className="min-h-5 text-xs leading-5 text-destructive">{newGoalErrors.target ?? ''}</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currentAmount">Current amount (₹)</Label>
                    <Input
                      id="currentAmount"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      value={newGoal.current || ''}
                      onChange={(e) => setNewGoal({...newGoal, current: parseInt(e.target.value) || 0})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pb-6">
                  <div className="space-y-2">
                    <Label htmlFor="deadline">Target date</Label>
                    <Input
                      id="deadline"
                      type="date"
                      className={fieldClass}
                      value={newGoal.deadline}
                      onChange={(e) => setNewGoal({...newGoal, deadline: e.target.value})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <select
                      id="category"
                      value={newGoal.category}
                      onChange={(e) => setNewGoal({...newGoal, category: e.target.value})}
                      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-[0.55]"
                    >
                      <option value="Investment">Investment</option>
                      <option value="Safety">Safety</option>
                      <option value="Retirement">Retirement</option>
                      <option value="Education">Education</option>
                    </select>
                  </div>
                </div>

                <Button type="submit" className="w-full transition-[color,background-color,transform] duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px">
                  Add goal
                </Button>
              </motion.form>
            </DialogContent>
          </Dialog>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {isLoading ? (
            <motion.div key="loading" {...arrive} className="space-y-3" role="status" aria-label="Loading your goals">
              {[0, 1, 2].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />)}
            </motion.div>
          ) : isError ? (
            <motion.section key="error" {...arrive} role="alert" className="rounded-xl border-l-2 border-destructive bg-secondary px-6 py-8">
              <h2 className="text-lg font-semibold text-foreground">Your goals could not load</h2>
              <p className="mt-2 text-sm text-muted-foreground">Check your connection, then try again. Nothing was changed.</p>
              <Button type="button" variant="outline" className="mt-5" disabled={isFetching} onClick={() => void refetch()}>{isFetching ? 'Retrying…' : 'Try again'}</Button>
            </motion.section>
          ) : goals.length === 0 ? (
            <motion.section key="empty" {...arrive} aria-labelledby="goals-empty-title" className="rounded-xl bg-secondary px-6 py-10 sm:px-8">
              <h2 id="goals-empty-title" className="text-lg font-semibold text-foreground">No goals yet</h2>
              <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">A goal with a target and a date shows how far you have come and what is left to save.</p>
              <Button type="button" className="mt-5 focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px" onClick={() => setIsDialogOpen(true)}>Add goal</Button>
            </motion.section>
          ) : (
            <motion.div key="goals" {...arrive} className="space-y-8">
              {/* Overall track */}
              <section aria-labelledby="overall-title">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 id="overall-title" className="text-lg font-semibold text-foreground">Overall progress</h2>
                  <span className="font-display text-xl font-semibold tabular-nums text-foreground">{Math.round(overallProgress)}%</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">Combined progress across all your financial goals</p>
                <Track value={overallProgress} label="Total progress" className="mt-4 h-3" />
                <dl className="mt-5 grid grid-cols-3 divide-x divide-border border-y border-border">
                  <div className="py-4 pr-4">
                    <dt className="text-sm text-muted-foreground">Total goals</dt>
                    <dd className="mt-1 font-display text-xl font-semibold tabular-nums text-foreground">{goals.length}</dd>
                  </div>
                  <div className="px-4 py-4">
                    <dt className="text-sm text-muted-foreground">Total saved</dt>
                    <dd className="mt-1 truncate font-display text-xl font-semibold tabular-nums text-foreground">{formatRupees(totalSavedAmount)}</dd>
                  </div>
                  <div className="py-4 pl-4">
                    <dt className="text-sm text-muted-foreground">Total target</dt>
                    <dd className="mt-1 truncate font-display text-xl font-semibold tabular-nums text-foreground">{formatRupees(totalGoalsAmount)}</dd>
                  </div>
                </dl>
              </section>

              {/* Goal tracks */}
              <section aria-labelledby="goal-list-title">
                <h2 id="goal-list-title" className="text-lg font-semibold text-foreground">Your goals</h2>
                <ul className="mt-2 divide-y divide-border border-b border-border">
                  <AnimatePresence initial={false}>
                    {goals.map((goal) => (
                      <motion.li key={goal.id} {...arrive} className="grid gap-4 py-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center md:gap-6">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-foreground">{goal.name}</h3>
                          <p className="mt-1 text-sm text-muted-foreground">
                            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">{goal.category}</span>
                            {goal.deadline && <span className="ml-2 tabular-nums">Target: {new Date(goal.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-baseline justify-between gap-3 text-sm tabular-nums">
                            <span><span className="font-semibold text-foreground">{formatRupees(goal.current)}</span> <span className="text-muted-foreground">of {formatRupees(goal.target)}</span></span>
                            <span className="text-foreground">{goal.progress}%</span>
                          </div>
                          <Track value={goal.progress} label={`${goal.name} progress`} className="mt-2 h-2" />
                        </div>

                        <div className="flex gap-2">
                          <Input
                            type="number"
                            inputMode="numeric"
                            placeholder="₹0"
                            aria-label={`Amount to add to ${goal.name}`}
                            className="h-10 flex-1 tabular-nums focus-visible:ring-2 focus-visible:ring-ring"
                            onKeyPress={(e) => {
                              if (e.key === 'Enter') {
                                const amount = parseInt((e.target as HTMLInputElement).value) || 0;
                                if (amount > 0) {
                                  updateGoal(goal.id, { current: goal.current + amount });
                                  (e.target as HTMLInputElement).value = '';
                                }
                              }
                            }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            className="h-10 transition-[color,background-color,transform] duration-[120ms] focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px"
                            onClick={(e) => {
                              const input = (e.target as HTMLElement).parentElement?.querySelector('input');
                              const amount = parseInt(input?.value || '0') || 0;
                              if (amount > 0) {
                                updateGoal(goal.id, { current: goal.current + amount });
                                if (input) input.value = '';
                              }
                            }}
                          >
                            Add
                          </Button>
                        </div>

                        <div className="flex gap-1 md:justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Edit ${goal.name}`}
                            className="focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px"
                            onClick={() => setEditingGoal(goal)}
                          >
                            <Edit2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <HoldToDelete label={`Delete ${goal.name}`} onConfirm={() => deleteGoal(goal.id)} />
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Edit Goal Dialog */}
        {editingGoal && (
          <Dialog open={!!editingGoal} onOpenChange={() => setEditingGoal(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit goal</DialogTitle>
                <DialogDescription>Update your goal details</DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="editName">Goal name</Label>
                  <Input
                    id="editName"
                    className={fieldClass}
                    value={editingGoal.name}
                    onChange={(e) => setEditingGoal({...editingGoal, name: e.target.value})}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="editTarget">Target amount (₹)</Label>
                    <Input
                      id="editTarget"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      value={editingGoal.target}
                      onChange={(e) => setEditingGoal({...editingGoal, target: parseInt(e.target.value) || 0})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="editCurrent">Current amount (₹)</Label>
                    <Input
                      id="editCurrent"
                      type="number"
                      inputMode="numeric"
                      className={fieldClass}
                      value={editingGoal.current}
                      onChange={(e) => setEditingGoal({...editingGoal, current: parseInt(e.target.value) || 0})}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="editDeadline">Target date</Label>
                  <Input
                    id="editDeadline"
                    type="date"
                    className={fieldClass}
                    value={editingGoal.deadline}
                    onChange={(e) => setEditingGoal({...editingGoal, deadline: e.target.value})}
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    onClick={() => {
                      updateGoal(editingGoal.id, editingGoal);
                      setEditingGoal(null);
                    }}
                    className="flex-1 focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px"
                  >
                    Update goal
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px"
                    onClick={() => setEditingGoal(null)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </main>

      </PageTransition>
      <Footer />
    </div>
  );
};

/* Determinate bar: transform scaleX on the inner bar, driven by the existing progress value (clamped for display only). */
function Track({ value, label, className = '' }: { value: number; label: string; className?: string }) {
  const clamped = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      className={`relative w-full overflow-hidden rounded-full bg-secondary ${className}`}
    >
      <div
        className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
        style={{ transform: `scaleX(${clamped / 100})` }}
      />
    </div>
  );
}

/*
 * Press and hold 900ms to delete (pointer). Keyboard activation (Enter or Space, click detail 0)
 * keeps the existing one-step delete. Under reduced motion a plain click deletes, as before.
 */
function HoldToDelete({ label, onConfirm }: { label: string; onConfirm: () => void }) {
  const reduceMotion = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const timer = useRef<number | null>(null);
  const hintTimer = useRef<number | null>(null);
  const confirmed = useRef(false);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
    if (hintTimer.current) window.clearTimeout(hintTimer.current);
  }, []);

  const cancel = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
    setHolding(false);
  };

  const start = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (reduceMotion || event.button !== 0) return;
    confirmed.current = false;
    setShowHint(false);
    setHolding(true);
    timer.current = window.setTimeout(() => {
      confirmed.current = true;
      timer.current = null;
      setHolding(false);
      onConfirm();
    }, 900);
  };

  const release = () => {
    const wasHolding = timer.current !== null;
    cancel();
    if (wasHolding && !confirmed.current) {
      setShowHint(true);
      if (hintTimer.current) window.clearTimeout(hintTimer.current);
      hintTimer.current = window.setTimeout(() => setShowHint(false), 2500);
    }
  };

  return (
    <span className="relative inline-flex items-center">
      <span aria-live="polite" className={`pointer-events-none absolute bottom-full right-0 mb-1 whitespace-nowrap text-xs text-muted-foreground transition-opacity duration-[220ms] ${showHint ? 'opacity-100' : 'opacity-0'}`}>
        {showHint ? 'Hold to delete' : ''}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={reduceMotion ? undefined : 'Hold to delete'}
        className="relative touch-manipulation select-none overflow-hidden text-destructive hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring active:translate-y-px"
        onPointerDown={start}
        onPointerUp={release}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onContextMenu={(event) => event.preventDefault()}
        onClick={(event) => {
          if (event.detail === 0 || reduceMotion) onConfirm();
        }}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-0 origin-left bg-destructive/15 ${holding ? 'transition-transform duration-[900ms] ease-linear' : 'transition-transform duration-[120ms]'}`}
          style={{ transform: `scaleX(${holding ? 1 : 0})` }}
        />
        <Trash2 className="relative h-4 w-4" aria-hidden="true" />
      </Button>
    </span>
  );
}

export default Goals;
