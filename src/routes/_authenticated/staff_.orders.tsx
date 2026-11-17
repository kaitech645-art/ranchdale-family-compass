import { createFileRoute } from '@tanstack/react-router';
import { StaffOrders } from '@/components/shop/StaffOrders';
import { staffOrdersQuery } from '@/lib/shop/order-queries';
import { adminHead } from '@/lib/admin/page';
import { Pending,ModuleError } from '@/components/admin/shared';
export const Route=createFileRoute('/_authenticated/staff_/orders')({head:()=>adminHead('Uniform orders'),loader:({context})=>context.queryClient.ensureQueryData(staffOrdersQuery),component:StaffOrders,pendingComponent:Pending,errorComponent:ModuleError});
