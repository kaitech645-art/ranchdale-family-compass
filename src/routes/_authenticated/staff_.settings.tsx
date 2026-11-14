import { createFileRoute } from '@tanstack/react-router';
import { ShopSettings } from '@/components/shop/ShopSettings';
import { staffShopQuery } from '@/lib/shop/queries';
import { adminHead } from '@/lib/admin/page';
import { Pending, ModuleError } from '@/components/admin/shared';
export const Route=createFileRoute('/_authenticated/staff_/settings')({head:()=>adminHead('Uniform shop settings'),loader:({context})=>context.queryClient.ensureQueryData(staffShopQuery),component:ShopSettings,pendingComponent:Pending,errorComponent:ModuleError});