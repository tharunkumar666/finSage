
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { AlertCircle, Plus, Edit2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import GoalQuestionCard from '@/components/goals/GoalQuestionCard';
import PageTransition from '@/components/PageTransition';
import { useCreateGoal, useDeleteGoal, useGoals, useUpdateGoal } from '@/hooks/useGoals';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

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
/* Numbers and dates in a field are set in Plex Mono, like every other figure. */
const fieldClass = 'font-figure';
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

  const addGoalFromQuestion = (preset?: 'emergency-fund') => {
    if (preset) setNewGoal({ name: 'Emergency fund', target: 0, current: 0, deadline: '', category: 'Safety' });
    setIsDialogOpen(true);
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
    <div className="min-h-dvh bg-background pb-20 md:pb-0">
      <Header />

      <PageTransition>
      <main id="main-content" role="main" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-16">
        <div className="mb-8 flex flex-col gap-5 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl text-foreground sm:text-4xl">Financial goals</h1>
            <p className="mt-3 text-base text-muted-foreground">Track and achieve your financial milestones</p>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setNewGoalErrors({}); }}>
            <DialogTrigger asChild>
              <Button type="button" className="self-start sm:self-auto">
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
                    aria-invalid={Boolean(newGoalErrors.name)}
                    aria-describedby="goalName-message"
                    value={newGoal.name}
                    onChange={(e) => { setNewGoalErrors((current) => ({ ...current, name: undefined })); setNewGoal({...newGoal, name: e.target.value}); }}
                    placeholder="Emergency fund"
                  />
                  <FieldLine id="goalName-message" message={newGoalErrors.name} />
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
                    <FieldLine id="targetAmount-message" message={newGoalErrors.target} />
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
                      className="h-11 w-full rounded-control border border-input bg-card px-3 text-base text-foreground outline outline-2 -outline-offset-[3px] outline-transparent transition-[background-color] duration-micro hover:bg-secondary focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-[0.55] md:text-sm"
                    >
                      <option value="Investment">Investment</option>
                      <option value="Safety">Safety</option>
                      <option value="Retirement">Retirement</option>
                      <option value="Education">Education</option>
                    </select>
                  </div>
                </div>

                <Button type="submit" className="w-full" loading={createGoalMutation.isPending}>
                  Add goal
                </Button>
              </motion.form>
            </DialogContent>
          </Dialog>
        </div>

        {!isLoading && !isError && <GoalQuestionCard goals={goalRows} onAddGoal={addGoalFromQuestion} />}

        <AnimatePresence mode="wait" initial={false}>
          {isLoading ? (
            <motion.div key="loading" {...arrive} role="status" aria-label="Loading your goals">
              <GoalsSkeleton />
            </motion.div>
          ) : isError ? (
            <motion.section key="error" {...arrive} role="alert" className="max-w-xl rounded-card border border-border bg-card px-6 py-6">
              <h2 className="flex items-center gap-2 text-xl text-foreground"><AlertCircle className="h-5 w-5 shrink-0 text-error" aria-hidden="true" /><span><span className="text-error">Error:</span> your goals could not load</span></h2>
              <p className="mt-3 text-sm text-muted-foreground">Check your connection, then try again. Nothing was changed.</p>
              <Button type="button" variant="secondary" className="mt-5" disabled={isFetching} onClick={() => void refetch()}>{isFetching ? 'Retrying…' : 'Try again'}</Button>
            </motion.section>
          ) : goals.length === 0 ? (
            <motion.section key="empty" {...arrive} aria-labelledby="goals-empty-title" className="dose-plastic dose-plastic--goals px-6 py-10 sm:px-10 sm:py-12">
              <h2 id="goals-empty-title" className="text-2xl text-foreground">No goals yet</h2>
              <p className="mt-3 max-w-md text-base leading-7 text-foreground/80">A goal with a target and a date shows how far you have come and what is left to save.</p>
              <Button type="button" className="mt-6" onClick={() => setIsDialogOpen(true)}>Add goal</Button>
            </motion.section>
          ) : (
            <motion.div key="goals" {...arrive} className="space-y-10">
              {/* Overall: one goals tray, the combined figure set like a label */}
              <section aria-labelledby="overall-title" className="dose-plastic dose-plastic--goals px-5 py-6 sm:px-8 sm:py-7">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
                  <div>
                    <h2 id="overall-title" className="text-xl text-foreground">Overall progress</h2>
                    <p className="mt-2 text-sm text-foreground/80">Combined progress across all your financial goals</p>
                  </div>
                  <p className="font-figure text-4xl font-medium leading-none text-foreground sm:text-5xl">{Math.round(overallProgress)}%</p>
                </div>
                <Track value={overallProgress} label="Total progress" className="mt-5 h-3 bg-card" />
                <dl className="mt-6 grid grid-cols-3 divide-x divide-foreground/15 border-t border-foreground/15">
                  <div className="min-w-0 pr-3 pt-4">
                    <dt className="text-sm text-foreground/80">Total goals</dt>
                    <dd className="mt-1 font-figure text-lg font-medium text-foreground sm:text-xl">{goals.length}</dd>
                  </div>
                  <div className="min-w-0 px-3 pt-4">
                    <dt className="text-sm text-foreground/80">Total saved</dt>
                    <dd className="mt-1 truncate font-figure text-lg font-medium text-foreground sm:text-xl">{formatRupees(totalSavedAmount)}</dd>
                  </div>
                  <div className="min-w-0 pl-3 pt-4">
                    <dt className="text-sm text-foreground/80">Total target</dt>
                    <dd className="mt-1 truncate font-figure text-lg font-medium text-foreground sm:text-xl">{formatRupees(totalGoalsAmount)}</dd>
                  </div>
                </dl>
              </section>

              {/* Goal tracks */}
              <section aria-labelledby="goal-list-title">
                <h2 id="goal-list-title" className="text-xl text-foreground">Your goals</h2>
                <ul className="mt-3 divide-y divide-border border-y border-border">
                  <AnimatePresence initial={false}>
                    {goals.map((goal) => (
                      <motion.li key={goal.id} {...arrive} className="grid gap-4 py-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center md:gap-6">
                        <div className="min-w-0">
                          <h3 className="truncate text-lg text-foreground">{goal.name}</h3>
                          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                            <span className="rounded-pill bg-secondary px-2.5 py-0.5 text-sm text-secondary-foreground">{goal.category}</span>
                            {goal.deadline && <span>Target: <span className="font-figure">{new Date(goal.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span></span>}
                          </p>
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-baseline justify-between gap-3 font-figure text-sm">
                            <span className="min-w-0 truncate"><span className="font-medium text-foreground">{formatRupees(goal.current)}</span> <span className="text-muted-foreground">of {formatRupees(goal.target)}</span></span>
                            <span className="font-medium text-foreground">{goal.progress}%</span>
                          </div>
                          <Track value={goal.progress} label={`${goal.name} progress`} className="mt-2 h-2" />
                        </div>

                        <div className="flex gap-2">
                          <Input
                            type="number"
                            inputMode="numeric"
                            placeholder="₹0"
                            aria-label={`Amount to add to ${goal.name}`}
                            className="flex-1 font-figure"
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
                            variant="secondary"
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
                            className="text-muted-foreground hover:text-foreground"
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

                <div className="flex gap-2 pt-2">
                  <Button
                    type="button"
                    onClick={() => {
                      updateGoal(editingGoal.id, editingGoal);
                      setEditingGoal(null);
                    }}
                    className="flex-1"
                  >
                    Update goal
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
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

/* The reserved helper line under a field: keeps the aria-describedby target, shows FieldError after a failed submit. */
function FieldLine({ id, message }: { id: string; message?: string }) {
  return message ? <FieldError id={id}>{message}</FieldError> : <p id={id} className="min-h-5" />;
}

/* Skeleton in the shape of the tray and the goal rows: still bars, no pulse. */
function GoalsSkeleton() {
  return (
    <div className="space-y-10" aria-hidden="true">
      <div className="space-y-5 rounded-card bg-secondary px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex items-end justify-between"><div className="h-6 w-44 rounded-control bg-muted" /><div className="h-10 w-24 rounded-control bg-muted" /></div>
        <div className="h-3 w-full rounded-pill bg-muted" />
        <div className="grid grid-cols-3 gap-4">{[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-control bg-muted" />)}</div>
      </div>
      <div className="divide-y divide-border border-y border-border">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-4 py-5 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto] md:items-center md:gap-6">
            <div className="space-y-2"><div className="h-5 w-40 rounded-control bg-muted" /><div className="h-4 w-28 rounded-control bg-muted" /></div>
            <div className="space-y-2"><div className="h-4 w-full rounded-control bg-muted" /><div className="h-2 w-full rounded-pill bg-muted" /></div>
            <div className="h-11 w-full rounded-control bg-muted" />
            <div className="h-11 w-24 rounded-control bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}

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
      className={cn('relative w-full overflow-hidden rounded-pill bg-muted', className)}
    >
      <div
        className="h-full w-full origin-left rounded-pill bg-foreground transition-transform duration-long ease-dose motion-reduce:transition-none"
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
      <span aria-live="polite" className={`pointer-events-none absolute bottom-full right-0 mb-1 whitespace-nowrap text-xs text-muted-foreground transition-opacity duration-short motion-reduce:transition-none ${showHint ? 'opacity-100' : 'opacity-0'}`}>
        {showHint ? 'Hold to delete' : ''}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        title={reduceMotion ? undefined : 'Hold to delete'}
        className="relative touch-manipulation select-none overflow-hidden text-error hover:bg-error-soft hover:text-error"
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
          className={`absolute inset-0 origin-left bg-error-soft ${holding ? 'transition-transform duration-[900ms] ease-linear' : 'transition-transform duration-micro'}`}
          style={{ transform: `scaleX(${holding ? 1 : 0})` }}
        />
        <Trash2 className="relative h-4 w-4" aria-hidden="true" />
      </Button>
    </span>
  );
}

export default Goals;
