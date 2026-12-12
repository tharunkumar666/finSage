import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import EmptyState from '@/components/EmptyState';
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
        <CardHeader className="px-4 pb-3 pt-4 sm:px-5 sm:pt-5">
          <CardTitle className="text-base font-display font-semibold">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent className="px-4 pb-4 sm:px-5">
          {isLoading ? (
            <div role="status" aria-label="Loading recent activity" className="space-y-3">
              {[...Array(3)].map((_, index) => <Skeleton key={index} className="h-14 rounded-lg" />)}
            </div>
          ) : isError ? (
            <div role="alert" className="flex flex-col gap-3 rounded-lg border border-destructive/20 bg-destructive/5 p-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-destructive">Recent activity could not be loaded.</p>
              {onRetry && <Button size="sm" variant="outline" onClick={onRetry}>Try again</Button>}
            </div>
          ) : activities.length === 0 ? (
            <EmptyState icon={Activity} title="No recent activity" description="Your actions will appear here as you use FinSage." />
          ) : (
            <div className="space-y-2">
              {activities.map((activity) => (
                <div key={activity.id} className="flex items-start justify-between gap-3 rounded-lg bg-muted/40 p-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium leading-5 text-foreground">{activity.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {activity.created_at ? new Date(activity.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : ''}
                    </p>
                  </div>
                  <Badge variant="secondary" className="shrink-0 rounded-md text-[10px]">{activity.category}</Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardActivity;

