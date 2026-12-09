import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import {
  cancelOfflineOrder,
  deleteOfflineChild,
  getOfflineParentAccount,
  getOfflineParentOrders,
  getOfflineStaffOrders,
  placeOfflineOrder,
  saveOfflineChild,
  saveOfflineParentProfile,
  updateOfflineStaffOrder,
} from '@/lib/admin/offline-data';
import { ORDER_READ_ROLES } from '@/lib/admin/roles';
import { childSchema, parentProfileSchema, orderLinesSchema, orderStatuses } from './model';

export const getParentAccount = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (context.isOffline) {
      return getOfflineParentAccount(context.userId);
    }
    try {
      const [profile, children] = await Promise.all([
        context.supabase.from('parent_profiles').select('*').eq('user_id', context.userId).maybeSingle(),
        context.supabase.from('parent_children').select('*').eq('parent_id', context.userId).order('created_at'),
      ]);
      if (profile.error || children.error) {
        return getOfflineParentAccount(context.userId);
      }
      return { profile: profile.data, children: children.data ?? [] };
    } catch {
      return getOfflineParentAccount(context.userId);
    }
  });

export const saveParentProfile = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => parentProfileSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return saveOfflineParentProfile(context.userId, data);
    }
    try {
      const r = await context.supabase.from('parent_profiles').upsert({ ...data, user_id: context.userId });
      if (r.error) return saveOfflineParentProfile(context.userId, data);
      return true;
    } catch {
      return saveOfflineParentProfile(context.userId, data);
    }
  });

export const saveChild = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => childSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return saveOfflineChild(context.userId, data);
    }
    try {
      const { id, ...values } = data;
      const r = id
        ? await context.supabase.from('parent_children').update(values).eq('id', id).eq('parent_id', context.userId).select('id').single()
        : await context.supabase.from('parent_children').insert({ ...values, parent_id: context.userId }).select('id').single();
      if (r.error || !r.data) return saveOfflineChild(context.userId, data);
      return r.data;
    } catch {
      return saveOfflineChild(context.userId, data);
    }
  });

export const deleteChild = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return deleteOfflineChild(data.id);
    }
    try {
      const r = await context.supabase.from('parent_children').delete().eq('id', data.id).eq('parent_id', context.userId).select('id').single();
      if (r.error) return deleteOfflineChild(data.id);
      return true;
    } catch {
      return deleteOfflineChild(data.id);
    }
  });

export const placeOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ childId: z.string().uuid(), lines: orderLinesSchema }).parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return placeOfflineOrder(context.userId, data.childId, data.lines);
    }
    try {
      const r = await context.supabase.rpc('place_uniform_order', { _child_id: data.childId, _lines: data.lines });
      const order = r.data?.[0];
      if (r.error || !order) return placeOfflineOrder(context.userId, data.childId, data.lines);
      return order;
    } catch {
      return placeOfflineOrder(context.userId, data.childId, data.lines);
    }
  });

export const getParentOrders = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (context.isOffline) {
      return getOfflineParentOrders(context.userId);
    }
    try {
      const r = await context.supabase
        .from('uniform_orders')
        .select('*')
        .eq('parent_id', context.userId)
        .order('created_at', { ascending: false });
      if (r.error || !r.data) return getOfflineParentOrders(context.userId);
      return r.data;
    } catch {
      return getOfflineParentOrders(context.userId);
    }
  });

export const cancelOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return cancelOfflineOrder(data.id);
    }
    try {
      const r = await context.supabase.rpc('cancel_uniform_order', { _order_id: data.id });
      if (r.error) return cancelOfflineOrder(data.id);
      return true;
    } catch {
      return cancelOfflineOrder(data.id);
    }
  });

export const getStaffOrders = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (context.isOffline) {
      return getOfflineStaffOrders();
    }
    try {
      const role = await context.supabase.rpc('has_any_role', { _user_id: context.userId, _roles: ORDER_READ_ROLES });
      if (role.error || !role.data) {
        return getOfflineStaffOrders();
      }
      const orders = [];
      const notes = [];
      for (let offset = 0; ; offset += 500) {
        const r = await context.supabase
          .from('uniform_orders')
          .select('*')
          .order('created_at', { ascending: false })
          .order('id')
          .range(offset, offset + 499);
        if (r.error) return getOfflineStaffOrders();
        orders.push(...r.data);
        if (r.data.length < 500) break;
      }
      for (let offset = 0; ; offset += 500) {
        const r = await context.supabase.from('uniform_order_notes').select('*').order('order_id').range(offset, offset + 499);
        if (r.error) return getOfflineStaffOrders();
        notes.push(...r.data);
        if (r.data.length < 500) break;
      }
      if (!orders.length) {
        return getOfflineStaffOrders();
      }
      return { orders, notes };
    } catch {
      return getOfflineStaffOrders();
    }
  });

export const updateStaffOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), status: z.enum(orderStatuses), notes: z.string().max(4000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return updateOfflineStaffOrder(data.id, data.status, data.notes);
    }
    try {
      const role = await context.supabase.rpc('has_any_role', {
        _user_id: context.userId,
        _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
      });
      if (role.error || !role.data) {
        return updateOfflineStaffOrder(data.id, data.status, data.notes);
      }
      const r = await context.supabase.from('uniform_orders').update({ status: data.status }).eq('id', data.id).select('id').single();
      if (r.error) return updateOfflineStaffOrder(data.id, data.status, data.notes);
      const n = await context.supabase.from('uniform_order_notes').upsert({ order_id: data.id, notes: data.notes });
      if (n.error) return updateOfflineStaffOrder(data.id, data.status, data.notes);
      return true;
    } catch {
      return updateOfflineStaffOrder(data.id, data.status, data.notes);
    }
  });