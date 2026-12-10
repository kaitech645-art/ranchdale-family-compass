import { queryOptions } from '@tanstack/react-query';
import { getOfflineDemoSession, hasSupabaseConfig } from '@/integrations/supabase/client';
import { getOfflineStaffOrders } from '@/lib/admin/offline-data';
import {
  getStoredParentAccount,
  getStoredParentOrders,
  mergeStaffOrdersWithLocalStorage,
} from './offline-parent-store';
import { getParentAccount, getParentOrders, getStaffOrders } from './orders.functions';

export const parentAccountQuery = (userId: string) =>
  queryOptions({
    queryKey: ['parent-account', userId],
    staleTime: 0,
    queryFn: async () => {
      const offline = getOfflineDemoSession();
      const fallbackEmail = offline?.user.email;
      if (!hasSupabaseConfig() || offline) {
        return getStoredParentAccount(userId, fallbackEmail);
      }
      try {
        return await getParentAccount();
      } catch {
        return getStoredParentAccount(userId, fallbackEmail);
      }
    },
  });

export const parentOrdersQuery = (userId: string) =>
  queryOptions({
    queryKey: ['parent-orders', userId],
    staleTime: 0,
    queryFn: async () => {
      const offline = getOfflineDemoSession();
      const fallbackEmail = offline?.user.email;
      if (!hasSupabaseConfig() || offline) {
        return getStoredParentOrders(userId, fallbackEmail);
      }
      try {
        return await getParentOrders();
      } catch {
        return getStoredParentOrders(userId, fallbackEmail);
      }
    },
  });

export const staffOrdersQuery = queryOptions({
  queryKey: ['staff-uniform-orders'],
  staleTime: 0,
  queryFn: async () => {
    const offline = getOfflineDemoSession();
    if (!hasSupabaseConfig() || offline) {
      return mergeStaffOrdersWithLocalStorage(getOfflineStaffOrders());
    }
    try {
      const remote = await getStaffOrders();
      return mergeStaffOrdersWithLocalStorage(remote);
    } catch {
      return mergeStaffOrdersWithLocalStorage(getOfflineStaffOrders());
    }
  },
});