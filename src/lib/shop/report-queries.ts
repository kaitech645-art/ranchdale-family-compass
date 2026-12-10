import { queryOptions } from '@tanstack/react-query';
import { getOfflineDemoSession, hasSupabaseConfig } from '@/integrations/supabase/client';
import { getOfflineReports } from '@/lib/admin/offline-data';
import { mergeReportsWithLocalStorage } from './offline-parent-store';
import { getReports } from './reports.functions';

export const reportsQuery = (month = '') =>
  queryOptions({
    queryKey: ['staff-reports', month],
    queryFn: async () => {
      const offline = getOfflineDemoSession();
      if (!hasSupabaseConfig() || offline) {
        return mergeReportsWithLocalStorage(getOfflineReports(month));
      }
      try {
        const remote = await getReports({ data: { month } });
        return mergeReportsWithLocalStorage(remote);
      } catch {
        return mergeReportsWithLocalStorage(getOfflineReports(month));
      }
    },
    staleTime: 0,
  });