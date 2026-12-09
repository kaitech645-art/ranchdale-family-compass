import { queryOptions } from '@tanstack/react-query';
import { getOfflineReports } from '@/lib/admin/offline-data';
import { getReports } from './reports.functions';

export const reportsQuery = (month = '') =>
  queryOptions({
    queryKey: ['staff-reports', month],
    queryFn: async () => {
      try {
        return await getReports({ data: { month } });
      } catch {
        return getOfflineReports(month);
      }
    },
    staleTime: 0,
  });