import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ActivityLog } from '@/types';

interface DashboardActivityProps {
  activities: ActivityLog[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const DashboardActivity = ({ activities, isLoading = false, isError = false, onRetry }: DashboardActivityProps) => {
  return (
    <div>
      <Card className="rounded-xl border-border shadow-none">
        <CardHeader className="px-4 pb-2 pt-4 sm:px-5 sm:pt-5">
          <CardTitle className="text-lg font-semibold">Recent activity</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-5">
          {isLoading ? (
            <div role="status" aria-label="Loading recent activity" className="divide-y divide-border">
              {[...Array(3)].map((_, index) => (
                <div key={index} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="w-full space-y-2">
                    <Skeleton className="h-4 w-3/4 rounded-md motion-reduce:animate-none" />
                    <Skeleton className="h-3 w-16 rounded-md motion-reduce:animate-none" />
                  </div>
                  <Skeleton className="h-4 w-14 shrink-0 rounded-md motion-reduce:animate-none" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div role="alert" className="flex flex-col gap-3 border-l-2 border-destructive pl-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-destructive">Recent activity could not be loaded.</p>
              {onRetry && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onRetry}
                  className="rounded-lg hover:bg-muted hover:text-foreground active:translate-y-px focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-[0.55]"
                >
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
            <ul className="divide-y divide-border">
              {activities.map((activity) => (
                <li key={activity.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium leading-5 text-foreground">{activity.description}</p>
                    <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                      {activity.created_at ? new Date(activity.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">{activity.category}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardActivity;
