import { queryOptions } from '@tanstack/react-query';
import { getShop,getStaffShop } from './shop.functions';
export const shopQuery=queryOptions({queryKey:['uniform-shop'],queryFn:()=>getShop(),staleTime:30_000});
export const staffShopQuery=queryOptions({queryKey:['staff-uniform-shop'],queryFn:()=>getStaffShop()});