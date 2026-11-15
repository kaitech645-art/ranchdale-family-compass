import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { itemSchema, settingsSchema, defaultSettings, type Item } from './model';
import { z } from 'zod';

export const getShop = createServerFn({method:'GET'}).handler(async()=>{
 const key=process.env['SUPABASE_PUBLISHABLE_KEY'];const url=process.env['SUPABASE_URL'];if(!key||!url)throw new Error('Shop is temporarily unavailable');
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers);if(key.startsWith('sb_')&&h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h});}}});
 const [products,settings]=await Promise.all([client.from('uniforms').select('*').eq('active',true).order('created_at'),client.from('uniform_shop_settings').select('*').eq('id',1).maybeSingle()]);
 if(products.error||settings.error)throw new Error('Unable to load the uniform shop');
 const paths=(products.data??[]).flatMap(p=>z.array(z.string()).parse(p.photos));
 const {supabaseAdmin}=await import('@/integrations/supabase/client.server');const signed=paths.length?await supabaseAdmin.storage.from('uniform-photos').createSignedUrls(paths,3600):null;
 const base=import.meta.env['VITE_SUPABASE_URL'];
 const items=(products.data??[]).map(p=>({...itemSchema.parse(p),id:p.id,photoUrls:z.array(z.string()).parse(p.photos).map(path=>{const link=signed?.data?.find(s=>s.path===path)?.signedUrl;return link?link.replace(url,base):'';}).filter(Boolean)})) as Item[];
 return {items,settings:settings.data?settingsSchema.parse(settings.data):defaultSettings};
});
export const getStaffShop=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).handler(async({context})=>{
 const {data:allowed}=await context.supabase.rpc('has_any_role',{_user_id:context.userId,_roles:['super_admin','headteacher','bursar','teacher']});if(!allowed)throw new Error('Staff access required');
 const [products,settings]=await Promise.all([context.supabase.from('uniforms').select('*').order('created_at'),context.supabase.from('uniform_shop_settings').select('*').eq('id',1).maybeSingle()]);if(products.error||settings.error)throw new Error('Unable to load inventory');
 const paths=(products.data??[]).flatMap(p=>z.array(z.string()).parse(p.photos));const signed=paths.length?await context.supabase.storage.from('uniform-photos').createSignedUrls(paths,3600):null;
 return {items:(products.data??[]).map(p=>({...itemSchema.parse(p),id:p.id,photoUrls:z.array(z.string()).parse(p.photos).map(path=>signed?.data?.find(s=>s.path===path)?.signedUrl??'').filter(Boolean)})) as Item[],settings:settings.data?settingsSchema.parse(settings.data):defaultSettings};
});
export const saveItem=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>itemSchema.parse(input)).handler(async({data,context})=>{const {id,...values}=data;const res=id?await context.supabase.from('uniforms').update(values).eq('id',id).select('id').single():await context.supabase.from('uniforms').insert(values).select('id').single();if(res.error)throw new Error(res.error.message);return res.data;});
export const deleteItem=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>z.object({id:z.string().uuid()}).parse(input)).handler(async({data,context})=>{const res=await context.supabase.from('uniforms').delete().eq('id',data.id).select('id').single();if(res.error)throw new Error(res.error.message);return true;});
export const saveSettings=createServerFn({method:'POST'}).middleware([requireSupabaseAuth]).inputValidator(input=>settingsSchema.parse(input)).handler(async({data,context})=>{const res=await context.supabase.from('uniform_shop_settings').upsert({...data,id:1}).select('id').single();if(res.error)throw new Error(res.error.message);return true;});