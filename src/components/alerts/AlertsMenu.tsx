import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { timeAgo } from '@/lib/activity';
import { alertText, type Alert } from '@/lib/alerts';
import { cn } from '@/lib/utils';

/** The bell in the header: price moves and payment reminders. Opening it marks them read. */
const AlertsMenu = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const queryKey = ['alerts', user?.id];
  const { data: alerts, isError } = useQuery({
    queryKey,
    queryFn: async (): Promise<Alert[]> => {
      const { data, error } = await supabase
        .from('alerts')
        .select('id, kind, item, data, created_at, read_at')
        .order('created_at', { ascending: false })
        .limit(20);
      if (error) throw new Error(error.message);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    refetchInterval: 15 * 60 * 1000,
    enabled: Boolean(user),
  });
  const unread = alerts?.filter((alert) => !alert.read_at) ?? [];

  const markRead = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase.from('alerts').update({ read_at: new Date().toISOString() }).in('id', ids);
      if (error) throw new Error(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  // Marked on closing, so the new ones stay marked while they are being read.
  const change = (next: boolean) => {
    setOpen(next);
    if (!next && unread.length > 0) markRead.mutate(unread.map((alert) => alert.id));
  };

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={unread.length > 0 ? `Alerts, ${unread.length} new` : 'Alerts'}>
          <Bell className="h-5 w-5" aria-hidden="true" />
          {unread.length > 0 && (
            <span aria-hidden="true" className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-pill bg-foreground px-1 font-figure text-xs font-medium text-background">
              {unread.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" collisionPadding={16} className="w-[min(22rem,calc(100vw-2rem))] rounded-card p-0" aria-label="Alerts">
        <h2 className="border-b border-border px-4 py-3 font-display text-lg text-foreground">Alerts</h2>
        {isError ? (
          <p role="alert" className="px-4 py-5 text-sm text-muted-foreground">Your alerts could not be loaded. They will be tried again shortly.</p>
        ) : !alerts || alerts.length === 0 ? (
          <p className="px-4 py-5 text-sm text-muted-foreground">Nothing yet. You’ll see price moves of 5% or more and debt payments coming up.</p>
        ) : (
          <ul className="max-h-[min(24rem,60dvh)] divide-y divide-border overflow-y-auto">
            {alerts.map((alert) => {
              const { title, detail, href } = alertText(alert);
              return (
                <li key={alert.id}>
                  <Link to={href} onClick={() => change(false)} className="block px-4 py-3 hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
                    <span className={cn('block break-words text-sm text-foreground', !alert.read_at && 'font-medium')}>
                      {!alert.read_at && <span className="sr-only">New: </span>}{title}
                    </span>
                    <span className="mt-0.5 flex justify-between gap-3 text-sm text-muted-foreground">
                      <span className="font-figure">{detail}</span>
                      <span className="shrink-0">{timeAgo(alert.created_at)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Link to="/settings#alerts" onClick={() => change(false)} className="flex min-h-11 items-center border-t border-border px-4 text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring">
          Choose alerts in Settings
        </Link>
      </PopoverContent>
    </Popover>
  );
};

export default AlertsMenu;
