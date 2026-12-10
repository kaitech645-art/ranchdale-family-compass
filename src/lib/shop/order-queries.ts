import { queryOptions } from '@tanstack/react-query';
import { getParentAccount, getParentOrders, getStaffOrders } from './orders.functions';

export const parentAccountQuery = (userId: string) =>
  queryOptions({
    queryKey: ['parent-account', userId],
    staleTime: 0,
    queryFn: () => getParentAccount(),
  });

export const parentOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ['parent-orders', userId],
    staleTime: 0,
    queryFn: () => getParentOrders(),
  });

export const staffOrdersQuery = queryOptions({
  queryKey: ['staff-uniform-orders'],
  staleTime: 0,
  queryFn: () => getStaffOrders(),
});