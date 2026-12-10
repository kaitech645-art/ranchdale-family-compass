import { queryOptions } from '@tanstack/react-query';
import { getReports } from './reports.functions';

export const reportsQuery = (month = '') =>
  queryOptions({
    queryKey: ['staff-reports', month],
    queryFn: () => getReports({ data: { month } }),
    staleTime: 0,
  });