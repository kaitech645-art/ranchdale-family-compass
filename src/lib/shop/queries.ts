import { queryOptions } from '@tanstack/react-query';
import { getOfflineShopData } from '@/lib/admin/offline-data';
import { getShop, getStaffShop } from './shop.functions';
import { fallbackShopData } from './sample-shop';

export const shopQuery = queryOptions({
  queryKey: ['uniform-shop'],
  queryFn: async () => {
    try {
      const data = await getShop();
      if (!data?.items?.length) {
        return fallbackShopData;
      }
      return data;
    } catch (error) {
      console.warn('[Uniform Shop] Failed to fetch shop data, using sample collection:', error);
      return fallbackShopData;
    }
  },
  staleTime: 30_000,
});

export const staffShopQuery = queryOptions({
  queryKey: ['staff-uniform-shop'],
  queryFn: async () => {
    try {
      const data = await getStaffShop();
      if (!data?.items?.length) {
        return getOfflineShopData();
      }
      return data;
    } catch {
      return getOfflineShopData();
    }
  },
});