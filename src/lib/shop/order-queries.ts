import { queryOptions } from '@tanstack/react-query';
import {
  getOfflineParentAccount,
  getOfflineParentOrders,
  getOfflineStaffOrders,
} from '@/lib/admin/offline-data';
import { getParentAccount, getParentOrders, getStaffOrders } from './orders.functions';

export const parentAccountQuery = (userId: string) =>
  queryOptions({
    queryKey: ['parent-account', userId],
    queryFn: async () => {
      try {
        return await getParentAccount();
      } catch {
        return getOfflineParentAccount(userId);
      }
    },
  });

export const parentOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ['parent-orders', userId],
    queryFn: async () => {
      try {
        return await getParentOrders();
      } catch {
        return getOfflineParentOrders(userId);
      }
    },
  });

export const staffOrdersQuery = queryOptions({
  queryKey: ['staff-uniform-orders'],
  queryFn: async () => {
    try {
      return await getStaffOrders();
    } catch {
      return getOfflineStaffOrders();
    }
  },
});