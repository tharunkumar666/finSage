import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

/** The saved choices from Settings, Preferences. Until they load, or if they cannot, everything stays visible and nothing extra is shared. */
export function usePreferences() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ['preferences', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_preferences')
        .select('dashboard_show_investment, dashboard_show_debt, dashboard_show_news, privacy_allow_data_collection, privacy_show_activity_history')
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data;
    },
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(user),
  });
  return {
    showInvestments: data?.dashboard_show_investment ?? true,
    showDebt: data?.dashboard_show_debt ?? true,
    showNews: data?.dashboard_show_news ?? true,
    showActivity: data?.privacy_show_activity_history ?? true,
    shareRiskProfile: data?.privacy_allow_data_collection ?? false,
  };
}
