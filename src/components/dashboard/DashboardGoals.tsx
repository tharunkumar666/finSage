import { Link } from 'react-router-dom';
import type { FinancialGoal } from '@/types';

interface DashboardGoalsProps {
  goals: FinancialGoal[];
}

const textLink =
  'inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline-offset-4 transition-colors duration-[var(--dur-micro)] hover:underline active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

const DashboardGoals = ({ goals }: DashboardGoalsProps) => {
  return (
    <section aria-labelledby="goals-heading" className="border-t border-border pt-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 id="goals-heading" className="text-lg font-semibold text-foreground">Financial goals</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">Track your progress</p>
        </div>
        <Link to="/goals" className={`-mt-2.5 ${textLink}`}>
          Manage
        </Link>
      </div>

      {goals.length === 0 ? (
        <div className="mt-4 rounded-xl bg-secondary px-5 py-6">
          <p className="text-base font-medium text-foreground">No goals set yet</p>
          <p className="mt-1 max-w-prose text-sm text-muted-foreground">Define your financial goals and track your progress.</p>
          <Link
            to="/goals"
            className="mt-4 inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-[background-color,transform] duration-[var(--dur-micro)] hover:bg-primary/90 active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Set a goal
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-border">
            {goals.slice(0, 4).map((goal) => {
              const current = goal.current_amount || 0;
              const progress = goal.target_amount > 0 ? (current / goal.target_amount) * 100 : 0;
              const shown = Math.min(progress, 100);
              return (
                <li key={goal.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="min-w-0 text-sm font-medium text-foreground">
                      <span className="break-words">{goal.name}</span>
                      {goal.category && <span className="ml-2 text-xs font-normal text-muted-foreground">{goal.category}</span>}
                    </p>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">{progress.toFixed(0)}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${goal.name} progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(shown)}
                    aria-valuetext={`${progress.toFixed(0)}%`}
                    className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full w-full origin-left rounded-full bg-primary"
                      style={{ transform: `scaleX(${shown / 100})` }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between gap-3 text-xs tabular-nums text-muted-foreground">
                    <span>₹{current.toLocaleString('en-IN')}</span>
                    <span>₹{goal.target_amount.toLocaleString('en-IN')}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          {goals.length > 4 && (
            <p className="mt-4 text-xs text-muted-foreground">Showing 4 of {goals.length} goals.</p>
          )}
        </>
      )}
    </section>
  );
};

export default DashboardGoals;
