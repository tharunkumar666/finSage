import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Monitor, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field-error';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { timeAgo } from '@/lib/activity';
import { deviceName, isPhone } from '@/lib/device';

/** Where this account is signed in, from Supabase's own session records. */
const SignedInDevices = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const queryKey = ['sessions', user?.id];
  const { data: sessions, isError, isFetching, refetch } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('list_my_sessions');
      if (error) throw new Error(error.message);
      return data;
    },
    enabled: Boolean(user),
  });

  const end = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc('end_my_session', { p_session_id: id });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast({ title: 'Device signed out', description: 'An open page there can keep working for up to an hour.' }); },
    onError: () => { toast({ title: 'Device not signed out', description: 'Check your connection and try again.', variant: 'destructive' }); },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  if (isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
        <FieldError>Your devices could not be loaded.</FieldError>
        <Button type="button" size="sm" variant="secondary" loading={isFetching} onClick={() => void refetch()}>Try again</Button>
      </div>
    );
  }
  if (!sessions) return <p role="status" className="py-3 text-sm text-muted-foreground">Loading your devices…</p>;

  return (
    <ul className="divide-y divide-border">
      {sessions.map((session) => {
        const Icon = isPhone(session.user_agent) ? Smartphone : Monitor;
        const name = deviceName(session.user_agent);
        return (
          <li key={session.id} className="flex items-center justify-between gap-4 py-3">
            <div className="flex min-w-0 items-start gap-3">
              <Icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">{name}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {session.is_current ? 'Active now' : `Last active ${timeAgo(session.last_active).toLowerCase()}`}
                  {', signed in '}
                  <span className="whitespace-nowrap">{new Date(session.signed_in_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </p>
              </div>
            </div>
            {session.is_current
              ? <Badge variant="outline" className="shrink-0">This device</Badge>
              : (
                <Button type="button" size="sm" variant="secondary" className="shrink-0" aria-label={`Sign out ${name}, last active ${timeAgo(session.last_active)}`}
                  loading={end.isPending && end.variables === session.id} disabled={end.isPending} onClick={() => end.mutate(session.id)}>
                  Sign out
                </Button>
              )}
          </li>
        );
      })}
    </ul>
  );
};

export default SignedInDevices;
