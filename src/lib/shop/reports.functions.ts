import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { getOfflineReports } from '@/lib/admin/offline-data';
import { ORDER_READ_ROLES } from '@/lib/admin/roles';
import { lusakaDate, type ReportOrder } from './reports';
import { sizeSchema, parseOrderItems } from './model';

export const getReports = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ month: z.string() }).parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return getOfflineReports(data.month);
    }

    try {
      const role = await context.supabase.rpc('has_any_role', { _user_id: context.userId, _roles: ORDER_READ_ROLES });
      if (role.error || !role.data) {
        return getOfflineReports(data.month);
      }

      const currentMonth = lusakaDate(new Date()).slice(0, 7);
      const month =
        /^\d{4}-(0[1-9]|1[0-2])$/.test(data.month) &&
        Number(data.month.slice(0, 4)) >= 2000 &&
        Number(data.month.slice(0, 4)) <= 2100
          ? data.month
          : currentMonth;
      const year = Number(month.slice(0, 4));

      const orders: ReportOrder[] = [];
      for (let offset = 0; ; offset += 500) {
        const result = await context.supabase
          .from('uniform_orders')
          .select('id,order_number,created_at,parent_name,child_name,child_level,child_gender,items,total,status')
          .gte('created_at', `${year - 1}-01-01T00:00:00+02:00`)
          .lt('created_at', `${year + 1}-01-01T00:00:00+02:00`)
          .order('created_at')
          .order('id')
          .range(offset, offset + 499);
        if (result.error) return getOfflineReports(data.month);
        orders.push(...result.data.map((o) => ({ ...o, items: parseOrderItems(o.items) })));
        if (result.data.length < 500) break;
      }

      const stock: { id: string; name: string; size: string; status: string; active: boolean }[] = [];
      for (let offset = 0; ; offset += 500) {
        const result = await context.supabase.from('uniforms').select('id,name,sizes,active').order('id').range(offset, offset + 499);
        if (result.error) return getOfflineReports(data.month);
        for (const item of result.data) {
          for (const size of z.array(sizeSchema).catch([]).parse(item.sizes)) {
            if (size.status !== 'In stock') {
              stock.push({ id: item.id, name: item.name, size: size.label, status: size.status, active: item.active });
            }
          }
        }
        if (result.data.length < 500) break;
      }

      return { orders, stock, month, currentMonth };
    } catch {
      return getOfflineReports(data.month);
    }
  });