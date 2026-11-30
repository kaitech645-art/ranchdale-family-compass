import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { childSchema, parentProfileSchema, orderLinesSchema, orderStatuses } from './model';
import { ORDER_READ_ROLES } from '@/lib/admin/roles';

export const getParentAccount=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const [profile,children]=await Promise.all([context.supabase.from('parent_profiles').select('*').eq('user_id',context.userId).maybeSingle(),context.supabase.from('parent_children').select('*').eq('parent_id',context.userId).order('created_at')]);
 if(profile.error||children.error)throw new Error('Unable to load your account');return {profile:profile.data,children:children.data??[]};
});
export const saveParentProfile=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>parentProfileSchema.parse(input)).handler(async({data,context})=>{
 const r=await context.supabase.from('parent_profiles').upsert({...data,user_id:context.userId});if(r.error)throw new Error('Unable to save your details');return true;
});
export const saveChild=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>childSchema.parse(input)).handler(async({data,context})=>{
 const {id,...values}=data;const r=id?await context.supabase.from('parent_children').update(values).eq('id',id).eq('parent_id',context.userId).select('id').single():await context.supabase.from('parent_children').insert({...values,parent_id:context.userId}).select('id').single();if(r.error)throw new Error('Unable to save child');return r.data;
});
export const deleteChild=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>z.object({id:z.string().uuid()}).parse(input)).handler(async({data,context})=>{const r=await context.supabase.from('parent_children').delete().eq('id',data.id).eq('parent_id',context.userId).select('id').single();if(r.error)throw new Error('Unable to remove child');return true;});
export const placeOrder=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>z.object({childId:z.string().uuid(),lines:orderLinesSchema}).parse(input)).handler(async({data,context})=>{const r=await context.supabase.rpc('place_uniform_order',{_child_id:data.childId,_lines:data.lines});if(r.error)throw new Error(r.error.message);const order=r.data?.[0];if(!order)throw new Error('Unable to place order');return order;});
export const getParentOrders=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{const r=await context.supabase.from('uniform_orders').select('*').eq('parent_id',context.userId).order('created_at',{ascending:false});if(r.error)throw new Error('Unable to load your orders');return r.data;});
export const cancelOrder=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>z.object({id:z.string().uuid()}).parse(input)).handler(async({data,context})=>{const r=await context.supabase.rpc('cancel_uniform_order',{_order_id:data.id});if(r.error)throw new Error(r.error.message);return true;});
export const getStaffOrders=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const role=await context.supabase.rpc('has_any_role',{_user_id:context.userId,_roles:ORDER_READ_ROLES});if(role.error||!role.data)throw new Error('Staff access required');
 const orders=[];const notes=[];
 for(let offset=0;;offset+=500){const r=await context.supabase.from('uniform_orders').select('*').order('created_at',{ascending:false}).order('id').range(offset,offset+499);if(r.error)throw new Error('Unable to load orders');orders.push(...r.data);if(r.data.length<500)break;}
 for(let offset=0;;offset+=500){const r=await context.supabase.from('uniform_order_notes').select('*').order('order_id').range(offset,offset+499);if(r.error)throw new Error('Unable to load notes');notes.push(...r.data);if(r.data.length<500)break;}
 return {orders,notes};
});
export const updateStaffOrder=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>z.object({id:z.string().uuid(),status:z.enum(orderStatuses),notes:z.string().max(4000)}).parse(input)).handler(async({data,context})=>{
 const role=await context.supabase.rpc('has_any_role',{_user_id:context.userId,_roles:['super_admin','headteacher','bursar','teacher']});if(role.error||!role.data)throw new Error('Staff access required');
 const r=await context.supabase.from('uniform_orders').update({status:data.status}).eq('id',data.id).select('id').single();if(r.error)throw new Error('Unable to update order');const n=await context.supabase.from('uniform_order_notes').upsert({order_id:data.id,notes:data.notes});if(n.error)throw new Error('Status saved, but notes could not be saved');return true;
});