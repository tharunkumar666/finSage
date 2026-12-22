import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { activityText, categoryLabel } from '@/lib/activity';
import type { ActivityLog } from '@/types';

interface DashboardActivityProps {
  activities: ActivityLog[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const bar = 'rounded-md bg-muted';

const DashboardActivity = ({ activities, isLoading = false, isError = false, onRetry }: DashboardActivityProps) => {
  return (
    <section aria-labelledby="activity-heading" className="rounded-card border border-border bg-card p-4 sm:p-6">
      <h2 id="activity-heading" className="font-display text-xl text-foreground">Recent activity</h2>
      <div className="mt-4">
        {isLoading ? (
          <div role="status" aria-label="Loading recent activity" className="divide-y divide-border">
            {[...Array(3)].map((_, index) => (
              <div key={index} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="w-full space-y-2">
                  <div className={`h-4 w-3/4 ${bar}`} />
                  <div className={`h-3.5 w-16 ${bar}`} />
                </div>
                <div className={`h-4 w-14 shrink-0 ${bar}`} />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div role="alert" className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
            <FieldError>Recent activity could not be loaded.</FieldError>
            {onRetry && (
              <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
                <RefreshCw aria-hidden="true" />
                Try again
              </Button>
            )}
          </div>
        ) : activities.length === 0 ? (
          <div className="py-2">
            <p className="text-sm font-medium text-foreground">No recent activity</p>
            <p className="mt-1 text-sm text-muted-foreground">Your actions will appear here as you use FinSage.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-short">
            {activities.map((activity) => (
              <li key={activity.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium leading-5 text-foreground">{activityText(activity.description)}</p>
                  {activity.details.length > 0 && <p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">{activity.details.join(', ')}</p>}
                  <p className="mt-1 font-figure text-sm text-muted-foreground">
                    {activity.created_at ? new Date(activity.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
                  </p>
                </div>
                <span className="shrink-0 text-sm text-muted-foreground">{categoryLabel(activity.category)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

export default DashboardActivity;
