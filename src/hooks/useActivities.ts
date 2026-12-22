import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ACTIVITY_COLUMNS } from '@/lib/activity';
import type { ActivityLog } from '@/types';

async function fetchActivities(limit: number): Promise<ActivityLog[]> {
  const { data, error } = await supabase
    .from('activity_history')
    .select(ACTIVITY_COLUMNS)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data;
}

export function useActivities(limit = 5) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['activities', user?.id, limit],
    queryFn: () => fetchActivities(limit),
    // Changes made on other pages show up as soon as this one opens.
    staleTime: 0,
    enabled: !!user,
  });
}

