// Which question FinSage asks about a user's goals, and when. Fixed rules and arithmetic only.

export interface GoalFacts {
  id: string;
  name: string;
  target_amount: number;
  current_amount: number | null;
  target_date: string | null;
  category: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export type GoalQuestionKind = 'date-passed' | 'reached' | 'behind' | 'no-date' | 'pace' | 'quiet' | 'emergency-fund';

export interface GoalQuestion {
  /** Stable name for the answer record. */
  key: string;
  kind: GoalQuestionKind;
  goal: GoalFacts | null;
  title: string;
  detail: string;
  /** Rupees still to save. */
  remaining: number;
  /** A later date to start from, as YYYY-MM-DD: what the current pace could meet, up to double the time left. */
  suggestedDate: string | null;
}

/** hidden_until is null when the user chose "Don't ask again". */
export interface GoalQuestionAnswer { question_key: string; hidden_until: string | null }

const DAY = 24 * 60 * 60 * 1000;
const MONTH_DAYS = 365.25 / 12;
const QUIET_DAYS = 30;
/** How far progress may trail the calendar before it counts as behind. */
const BEHIND_MARGIN = 0.1;
const MAX_MONTHS = 600;

const rupees = (value: number) => `₹${Math.ceil(value).toLocaleString('en-IN')}`;
const pad = (value: number) => String(value).padStart(2, '0');

/** The user's calendar day, so a goal due today is not overdue. */
export const localDay = (now: Date): string => `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to.slice(0, 10)}T00:00:00Z`) - Date.parse(`${from.slice(0, 10)}T00:00:00Z`)) / DAY);
const addMonths = (day: string, months: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + Math.ceil(Math.min(months, MAX_MONTHS) * MONTH_DAYS) * DAY).toISOString().slice(0, 10);

/** Savings needed each month to finish by a date; under a month counts as one. Null if the date is not ahead. */
export function monthlyNeeded(remaining: number, targetDate: string, today: string): number | null {
  const days = daysBetween(today, targetDate);
  if (!Number.isFinite(days) || days <= 0 || remaining <= 0) return null;
  return remaining / Math.max(1, days / MONTH_DAYS);
}

function questionFor(goal: GoalFacts, now: Date): GoalQuestion[] {
  const target = Number(goal.target_amount) || 0;
  const saved = Number(goal.current_amount) || 0;
  const remaining = Math.max(0, target - saved);
  if (target <= 0) return [];
  const today = localDay(now);
  const ask = (kind: GoalQuestionKind, title: string, detail: string, suggestedDate: string | null = null): GoalQuestion =>
    ({ key: `${kind}:${goal.id}`, kind, goal, title, detail, remaining, suggestedDate });

  if (remaining === 0) return [ask('reached', `You reached ${goal.name}. What’s next?`, `You’ve saved the full ${rupees(target)}.`)];

  const questions: GoalQuestion[] = [];
  if (!goal.target_date) {
    questions.push(ask('no-date', `When do you need the money for ${goal.name}?`, 'With a date, FinSage can show how much to save each month.'));
  } else {
    const daysLeft = daysBetween(today, goal.target_date);
    // Due today: still on time, but too late to plan a monthly amount.
    if (daysLeft < 0) {
      return [ask('date-passed', `Did you reach ${goal.name}?`, `Its date has passed, with ${rupees(remaining)} left to save.`, addMonths(today, 6))];
    }
    const monthly = monthlyNeeded(remaining, goal.target_date, today);
    if (monthly !== null) {
      const daysIn = goal.created_at ? Math.max(0, daysBetween(goal.created_at, today)) : 0;
      const elapsed = daysIn / Math.max(1, daysIn + daysLeft);
      const monthsLeft = Math.max(1, daysLeft / MONTH_DAYS);
      if (daysIn >= QUIET_DAYS && saved / target < elapsed - BEHIND_MARGIN) {
        const pace = saved / (daysIn / MONTH_DAYS);
        const later = addMonths(today, Math.max(monthsLeft + 1, Math.min(pace > 0 ? remaining / pace : Infinity, monthsLeft * 2)));
        questions.push(ask('behind', `${goal.name} is behind schedule. Keep the date, or move it?`, `Keeping the date means saving about ${rupees(monthly)} a month.`, later));
      } else {
        questions.push(ask('pace', `Can you save about ${rupees(monthly)} a month for ${goal.name}?`, `That covers the ${rupees(remaining)} left by your date.`, addMonths(today, monthsLeft * 2)));
      }
    }
  }
  if (goal.updated_at && now.getTime() - Date.parse(goal.updated_at) >= QUIET_DAYS * DAY) {
    questions.push(ask('quiet', `Did you save anything towards ${goal.name} lately?`, 'Nothing has changed on this goal for 30 days or more.'));
  }
  return questions;
}

const ORDER: GoalQuestionKind[] = ['date-passed', 'reached', 'behind', 'no-date', 'pace', 'quiet', 'emergency-fund'];

/** Every question worth asking now, most important first. */
export function goalQuestions(goals: GoalFacts[], answers: GoalQuestionAnswer[], now: Date = new Date()): GoalQuestion[] {
  const hidden = new Set(answers
    .filter((answer) => answer.hidden_until === null || Date.parse(answer.hidden_until) > now.getTime())
    .map((answer) => answer.question_key));
  const questions = goals.flatMap((goal) => questionFor(goal, now));
  if (!goals.some((goal) => goal.category === 'Safety' || /emergency|rainy/i.test(goal.name))) {
    questions.push({
      key: 'emergency-fund', kind: 'emergency-fund', goal: null, remaining: 0, suggestedDate: null,
      title: 'Do you have 3 to 6 months of expenses set aside?',
      detail: 'An emergency fund covers things like a lost job or a hospital bill.',
    });
  }
  return questions
    .filter((question) => !hidden.has(question.key))
    .sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
}

export const hideFor = (days: number, now: Date = new Date()): string => new Date(now.getTime() + days * DAY).toISOString();
