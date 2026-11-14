import { createFileRoute } from '@tanstack/react-router';
import { Inventory } from '@/components/shop/Inventory';
import { staffShopQuery } from '@/lib/shop/queries';
import { adminHead } from '@/lib/admin/page';
import { Pending, ModuleError } from '@/components/admin/shared';
export const Route=createFileRoute('/_authenticated/staff')({head:()=>adminHead('Uniform inventory'),loader:({context})=>context.queryClient.ensureQueryData(staffShopQuery),component:Inventory,pendingComponent:Pending,errorComponent:ModuleError});