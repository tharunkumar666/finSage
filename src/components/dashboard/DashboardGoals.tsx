import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import type { FinancialGoal } from '@/types';

interface DashboardGoalsProps {
  goals: FinancialGoal[];
}

// Links are ink, underlined; the underline turns green on hover.
const textLink =
  'inline-flex min-h-11 min-w-11 items-center rounded-control text-sm font-medium text-foreground underline decoration-border decoration-1 underline-offset-4 transition-[text-decoration-color,transform] duration-micro hover:decoration-signal hover:decoration-2 active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const formatRupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2 });

const DashboardGoals = ({ goals }: DashboardGoalsProps) => {
  if (goals.length === 0) {
    return (
      <section aria-labelledby="goals-heading">
        <h2 id="goals-heading" className="font-display text-xl text-foreground">Financial goals</h2>
        <div className="dose-plastic dose-plastic--goals mt-4 grid justify-items-start gap-2 px-5 py-6 sm:px-6">
          <h3 className="font-display text-lg text-foreground">No goals set yet</h3>
          <p className="max-w-prose text-sm text-foreground">Define your financial goals and track your progress.</p>
          <Button asChild className="mt-2">
            <Link to="/goals">Set a goal</Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="goals-heading" className="rounded-card border border-border bg-card p-4 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="goals-heading" className="font-display text-xl text-foreground">Financial goals</h2>
          <p className="mt-1 text-sm text-muted-foreground">Track your progress</p>
        </div>
        <Link to="/goals" className={`-mt-2.5 ${textLink}`}>
          Manage
        </Link>
      </div>

      <ul className="mt-4 divide-y divide-border">
        {goals.slice(0, 4).map((goal) => {
          const current = goal.current_amount || 0;
          const progress = goal.target_amount > 0 ? (current / goal.target_amount) * 100 : 0;
          const shown = Math.min(progress, 100);
          return (
            <li key={goal.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <p className="min-w-0 text-base font-medium text-foreground">
                  <span className="break-words">{goal.name}</span>
                  {goal.category && <span className="ml-2 text-sm font-normal text-muted-foreground">{goal.category}</span>}
                </p>
                <span className="shrink-0 font-figure text-sm font-medium text-foreground">{progress.toFixed(0)}%</span>
              </div>
              <div
                role="progressbar"
                aria-label={`${goal.name} progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(shown)}
                aria-valuetext={`${progress.toFixed(0)}%`}
                className="mt-2 h-2 w-full overflow-hidden rounded-pill bg-muted"
              >
                <div
                  className="h-full w-full origin-left rounded-pill bg-foreground motion-safe:transition-transform motion-safe:duration-long motion-safe:ease-dose"
                  style={{ transform: `scaleX(${shown / 100})` }}
                />
              </div>
              <div className="mt-2 flex justify-between gap-3 font-figure text-sm text-muted-foreground">
                <span>{formatRupees.format(current)}</span>
                <span>{formatRupees.format(goal.target_amount)}</span>
              </div>
            </li>
          );
        })}
      </ul>
      {goals.length > 4 && (
        <p className="mt-4 text-sm text-muted-foreground">Showing 4 of {goals.length} goals.</p>
      )}
    </section>
  );
};

export default DashboardGoals;
