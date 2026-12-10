import { queryOptions } from '@tanstack/react-query';
import { getShop, getStaffShop } from './shop.functions';

export const shopQuery = queryOptions({
  queryKey: ['uniform-shop'],
  queryFn: async () => {
    try {
      return await getShop();
    } catch (error) {
      console.error(
        '[Uniform Shop] Failed to load uniforms:',
        error instanceof Error ? error.message : String(error),
      );
      throw error;
    }
  },
  staleTime: 30_000,
});

export const staffShopQuery = queryOptions({
  queryKey: ['staff-uniform-shop'],
  queryFn: () => getStaffShop(),
  staleTime: 0,
});