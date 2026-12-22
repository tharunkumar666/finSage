import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useGoalQuestions } from '@/hooks/useGoalQuestions';
import { useUpdateGoal } from '@/hooks/useGoals';
import { toast } from '@/hooks/use-toast';
import { hideFor, localDay, monthlyNeeded, type GoalQuestion } from '@/lib/goalQuestions';
import type { FinancialGoal, UpdateGoalDTO } from '@/types';

const formatRupees = (value: number) => `₹${Math.ceil(value).toLocaleString('en-IN')}`;
const MONTH = 30;
const WEEK = 7;

interface GoalQuestionCardProps {
  goals: FinancialGoal[];
  /** Opens the Add goal form, filled in for an emergency fund when asked. */
  onAddGoal: (preset?: 'emergency-fund') => void;
}

/** Asks one question at a time about the user's goals. A goal changes only when they press a button that says so. */
const GoalQuestionCard = ({ goals, onAddGoal }: GoalQuestionCardProps) => {
  const { questions, hide } = useGoalQuestions(goals);
  const updateGoal = useUpdateGoal();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const answered = useRef(false);
  const question = questions[0];

  // The button just pressed is gone with its question, so keyboard focus moves to the next one.
  useEffect(() => {
    if (answered.current) heading.current?.focus();
    answered.current = false;
  }, [question?.key]);

  const answer = async (message: string, hidden: { keys: string[]; until: string | null } | null, change?: UpdateGoalDTO) => {
    setBusy(true);
    try {
      if (change) await updateGoal.mutateAsync(change);
      answered.current = true;
      // Hidden first, so the refreshed goal does not bring up a follow-up that was just settled.
      if (hidden) await hide.mutateAsync(hidden);
      setSaid(message);
    } catch (error) {
      answered.current = false;
      toast({ title: 'Answer not saved', description: error instanceof Error ? error.message : 'Try again.', variant: 'destructive' });
    } finally {
      if (change) await queryClient.invalidateQueries({ queryKey: ['goals'] });
      setBusy(false);
    }
  };

  return (
    <>
      <p role="status" className="sr-only">{said}</p>
      {question && (
        <section aria-labelledby="goal-question-title" className="mb-10 rounded-card border border-border bg-card px-5 py-5 sm:px-6">
          <p className="text-sm text-muted-foreground">A question about your goals</p>
          <h2 id="goal-question-title" ref={heading} tabIndex={-1} className="mt-1 max-w-2xl break-words text-xl text-foreground outline-none">{question.title}</h2>
          <p className="mt-2 max-w-2xl text-base text-muted-foreground">{question.detail}</p>
          <Answers key={question.key} question={question} busy={busy} answer={answer} onAddGoal={onAddGoal} />
          <div className="mt-4 flex flex-wrap gap-x-2 border-t border-border pt-2">
            <Button type="button" variant="ghost" className="text-muted-foreground" disabled={busy}
              onClick={() => void answer('Hidden for a week.', { keys: [question.key], until: hideFor(WEEK) })}>Not now</Button>
            <Button type="button" variant="ghost" className="text-muted-foreground" disabled={busy}
              onClick={() => void answer('This question will not come back.', { keys: [question.key], until: null })}>Don’t ask again</Button>
          </div>
        </section>
      )}
    </>
  );
};

interface AnswersProps {
  question: GoalQuestion;
  busy: boolean;
  answer: (message: string, hidden: { keys: string[]; until: string | null } | null, change?: UpdateGoalDTO) => Promise<void>;
  onAddGoal: GoalQuestionCardProps['onAddGoal'];
}

function Answers({ question, busy, answer, onAddGoal }: AnswersProps) {
  const [choosingDate, setChoosingDate] = useState(false);
  const { goal, key, kind, remaining } = question;
  const never = { keys: [key], until: null };
  const month = () => ({ keys: [key], until: hideFor(MONTH) });
  const row = 'mt-4 flex flex-wrap gap-2';

  if (!goal) {
    return (
      <div className={row}>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void answer('Saved.', never)}>Yes, I do</Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => onAddGoal('emergency-fund')}>Not yet, start a goal</Button>
      </div>
    );
  }

  if (kind === 'no-date' || choosingDate) return <DateAnswer question={question} goalId={goal.id} busy={busy} answer={answer} />;
  if (kind === 'quiet') return <AmountAnswer saved={Number(goal.current_amount) || 0} goalId={goal.id} busy={busy} answer={answer} onNothing={() => void answer('Saved.', month())} />;

  if (kind === 'reached') {
    return (
      <div className={row}>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => { void answer('Saved.', never); onAddGoal(); }}>Start another goal</Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => void answer('Saved.', never)}>Nothing for now</Button>
      </div>
    );
  }

  if (kind === 'date-passed') {
    return (
      <div className={row}>
        <Button type="button" variant="secondary" disabled={busy}
          onClick={() => void answer('Goal marked as reached.', { keys: [`reached:${goal.id}`], until: hideFor(1) }, { id: goal.id, current_amount: Number(goal.target_amount) })}>
          Yes, add the last {formatRupees(remaining)}
        </Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={() => setChoosingDate(true)}>Not yet, choose a new date</Button>
      </div>
    );
  }

  return (
    <div className={row}>
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void answer('Your date stays the same.', month())}>{kind === 'behind' ? 'Keep the date' : 'Yes, I can'}</Button>
      <Button type="button" variant="secondary" disabled={busy} onClick={() => setChoosingDate(true)}>{kind === 'behind' ? 'Move the date' : 'No, choose a later date'}</Button>
    </div>
  );
}

function DateAnswer({ question, goalId, busy, answer }: { question: GoalQuestion; goalId: string; busy: boolean; answer: AnswersProps['answer'] }) {
  const [date, setDate] = useState(question.suggestedDate ?? '');
  const [error, setError] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const monthly = date ? monthlyNeeded(question.remaining, date, localDay(new Date())) : null;

  // Opened by a button that is now gone, so focus follows into the field.
  useEffect(() => { if (question.kind !== 'no-date') field.current?.focus(); }, [question.kind]);

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (monthly === null) {
      setError('Choose a date after today.');
      field.current?.focus();
      return;
    }
    // The monthly amount was shown here, so it is not asked about again straight away.
    void answer('Date saved.', { keys: ['pace', 'behind'].map((kind) => `${kind}:${goalId}`), until: hideFor(MONTH) }, { id: goalId, target_date: date });
  };

  return (
    <form onSubmit={save} noValidate className="mt-4 max-w-sm">
      <Label htmlFor="goal-question-date">Target date</Label>
      <div className="mt-1.5 flex gap-2">
        <Input ref={field} id="goal-question-date" type="date" className="min-w-0 flex-1 font-figure" value={date}
          aria-invalid={Boolean(error)} aria-describedby="goal-question-date-message"
          onChange={(event) => { setError(''); setDate(event.target.value); }} />
        <Button type="submit" loading={busy}>Save date</Button>
      </div>
      {error
        ? <FieldError id="goal-question-date-message">{error}</FieldError>
        : <p id="goal-question-date-message" className="mt-1.5 min-h-5 text-sm text-muted-foreground">{monthly !== null && `About ${formatRupees(monthly)} a month until then.`}</p>}
    </form>
  );
}

function AmountAnswer({ saved, goalId, busy, answer, onNothing }: { saved: number; goalId: string; busy: boolean; answer: AnswersProps['answer']; onNothing: () => void }) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const field = useRef<HTMLInputElement>(null);

  const save = (event: React.FormEvent) => {
    event.preventDefault();
    const added = Number(amount);
    if (!Number.isFinite(added) || added <= 0) {
      setError('Enter an amount above ₹0.');
      field.current?.focus();
      return;
    }
    void answer('Amount added.', null, { id: goalId, current_amount: saved + added });
  };

  return (
    <form onSubmit={save} noValidate className="mt-4">
      <Label htmlFor="goal-question-amount">Amount you saved (₹)</Label>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <Input ref={field} id="goal-question-amount" type="number" inputMode="decimal" className="w-40 font-figure" value={amount}
          aria-invalid={Boolean(error)} aria-describedby={error ? 'goal-question-amount-message' : undefined}
          onChange={(event) => { setError(''); setAmount(event.target.value); }} />
        <Button type="submit" loading={busy}>Add amount</Button>
        <Button type="button" variant="secondary" disabled={busy} onClick={onNothing}>Nothing yet</Button>
      </div>
      {error && <FieldError id="goal-question-amount-message">{error}</FieldError>}
    </form>
  );
}

export default GoalQuestionCard;
