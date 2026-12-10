import { createServerFn } from '@tanstack/react-start';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { ORDER_READ_ROLES } from '@/lib/admin/roles';
import { childSchema, parentProfileSchema, orderLinesSchema, orderStatuses, type OrderStatus } from './model';

export async function loadParentAccount(supabase: SupabaseClient<Database>, userId: string) {
  const [profile, children] = await Promise.all([
    supabase.from('parent_profiles').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('parent_children').select('*').eq('parent_id', userId).order('created_at'),
  ]);
  if (profile.error) throw new Error(profile.error.message);
  if (children.error) throw new Error(children.error.message);
  return { profile: profile.data, children: children.data ?? [] };
}

export async function upsertParentProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  data: z.infer<typeof parentProfileSchema>,
) {
  const r = await supabase.from('parent_profiles').upsert({ ...data, user_id: userId });
  if (r.error) throw new Error(r.error.message);
  return true;
}

export async function upsertParentChild(
  supabase: SupabaseClient<Database>,
  userId: string,
  data: z.infer<typeof childSchema>,
) {
  const { id, ...values } = data;
  const r = id
    ? await supabase
        .from('parent_children')
        .update(values)
        .eq('id', id)
        .eq('parent_id', userId)
        .select('id')
        .single()
    : await supabase
        .from('parent_children')
        .insert({ ...values, parent_id: userId })
        .select('id')
        .single();
  if (r.error || !r.data) throw new Error(r.error?.message ?? 'Unable to save child');
  return r.data;
}

export async function removeParentChild(
  supabase: SupabaseClient<Database>,
  userId: string,
  childId: string,
) {
  const r = await supabase
    .from('parent_children')
    .delete()
    .eq('id', childId)
    .eq('parent_id', userId)
    .select('id')
    .single();
  if (r.error) throw new Error(r.error.message);
  return true;
}

export async function createParentOrder(
  supabase: SupabaseClient<Database>,
  childId: string,
  lines: z.infer<typeof orderLinesSchema>,
) {
  const r = await supabase.rpc('place_uniform_order', { _child_id: childId, _lines: lines });
  const order = r.data?.[0];
  if (r.error || !order) throw new Error(r.error?.message ?? 'Unable to place order');
  return order;
}

export async function loadParentOrders(supabase: SupabaseClient<Database>, userId: string) {
  const r = await supabase
    .from('uniform_orders')
    .select('*')
    .eq('parent_id', userId)
    .order('created_at', { ascending: false });
  if (r.error) throw new Error(r.error.message);
  return r.data ?? [];
}

export async function cancelParentOrderById(supabase: SupabaseClient<Database>, orderId: string) {
  const r = await supabase.rpc('cancel_uniform_order', { _order_id: orderId });
  if (r.error) throw new Error(r.error.message);
  return true;
}

export async function loadStaffOrders(supabase: SupabaseClient<Database>, userId: string) {
  const role = await supabase.rpc('has_any_role', { _user_id: userId, _roles: ORDER_READ_ROLES });
  if (role.error || !role.data) {
    throw new Error('Forbidden');
  }
  const orders = [];
  const notes = [];
  for (let offset = 0; ; offset += 500) {
    const r = await supabase
      .from('uniform_orders')
      .select('*')
      .order('created_at', { ascending: false })
      .order('id')
      .range(offset, offset + 499);
    if (r.error) throw new Error(r.error.message);
    orders.push(...r.data);
    if (r.data.length < 500) break;
  }
  for (let offset = 0; ; offset += 500) {
    const r = await supabase
      .from('uniform_order_notes')
      .select('*')
      .order('order_id')
      .range(offset, offset + 499);
    if (r.error) throw new Error(r.error.message);
    notes.push(...r.data);
    if (r.data.length < 500) break;
  }
  return { orders, notes };
}

export async function updateOrderAsStaff(
  supabase: SupabaseClient<Database>,
  userId: string,
  data: { id: string; status: OrderStatus; notes: string },
) {
  const role = await supabase.rpc('has_any_role', {
    _user_id: userId,
    _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
  });
  if (role.error || !role.data) {
    throw new Error('Forbidden');
  }
  const r = await supabase
    .from('uniform_orders')
    .update({ status: data.status })
    .eq('id', data.id)
    .select('id')
    .single();
  if (r.error) throw new Error(r.error.message);
  const n = await supabase
    .from('uniform_order_notes')
    .upsert({ order_id: data.id, notes: data.notes });
  if (n.error) throw new Error(n.error.message);
  return true;
}

export const getParentAccount = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadParentAccount(context.supabase, context.userId));

export const saveParentProfile = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => parentProfileSchema.parse(input))
  .handler(async ({ data, context }) => upsertParentProfile(context.supabase, context.userId, data));

export const saveChild = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => childSchema.parse(input))
  .handler(async ({ data, context }) => upsertParentChild(context.supabase, context.userId, data));

export const deleteChild = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => removeParentChild(context.supabase, context.userId, data.id));

export const placeOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ childId: z.string().uuid(), lines: orderLinesSchema }).parse(input))
  .handler(async ({ data, context }) => createParentOrder(context.supabase, data.childId, data.lines));

export const getParentOrders = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadParentOrders(context.supabase, context.userId));

export const cancelOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => cancelParentOrderById(context.supabase, data.id));

export const getStaffOrders = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => loadStaffOrders(context.supabase, context.userId));

export const updateStaffOrder = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z.object({ id: z.string().uuid(), status: z.enum(orderStatuses), notes: z.string().max(4000) }).parse(input),
  )
  .handler(async ({ data, context }) => updateOrderAsStaff(context.supabase, context.userId, data));