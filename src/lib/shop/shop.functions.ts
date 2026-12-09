import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { itemSchema, settingsSchema, defaultSettings, type Item } from './model';
import { z } from 'zod';

const sampleShopItems: Item[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    name: 'School Uniform Shirt',
    category: 'shirt',
    gender: 'Unisex',
    level: 'All levels',
    description: 'Breathable cotton-blend school shirt with neat collar and school-ready tailoring.',
    colour: 'White',
    material: 'Polycotton',
    sizes: [
      { label: 'Age 5-6', price: 140, status: 'In stock' },
      { label: 'Age 7-8', price: 150, status: 'In stock' },
      { label: 'Age 9-10', price: 165, status: 'In stock' },
      { label: 'Age 11-12', price: 180, status: 'Low stock' },
    ],
    photos: [],
    photoUrls: [],
    sample_photo: 'shirt',
    is_sample: true,
    active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    name: 'Pleated School Skirt',
    category: 'skirt',
    gender: 'Girls',
    level: 'All levels',
    description: 'Durable pleated uniform skirt designed for comfort through the school day.',
    colour: 'Charcoal',
    material: 'Polyester twill',
    sizes: [
      { label: 'Age 5-6', price: 170, status: 'In stock' },
      { label: 'Age 7-8', price: 185, status: 'In stock' },
      { label: 'Age 9-10', price: 200, status: 'In stock' },
    ],
    photos: [],
    photoUrls: [],
    sample_photo: 'skirt',
    is_sample: true,
    active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    name: 'Tailored School Trousers',
    category: 'trousers',
    gender: 'Boys',
    level: 'All levels',
    description: 'Hard-wearing school trousers with reinforced seams and adjustable waist.',
    colour: 'Charcoal',
    material: 'Polyester twill',
    sizes: [
      { label: 'Age 5-6', price: 180, status: 'In stock' },
      { label: 'Age 7-8', price: 195, status: 'In stock' },
      { label: 'Age 9-10', price: 215, status: 'In stock' },
    ],
    photos: [],
    photoUrls: [],
    sample_photo: 'trousers',
    is_sample: true,
    active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    name: 'Ranchdale School Jersey',
    category: 'jersey',
    gender: 'Unisex',
    level: 'All levels',
    description: 'Warm knitted V-neck school jersey in Ranchdale green.',
    colour: 'Leaf green',
    material: 'Acrylic knit',
    sizes: [
      { label: 'Small', price: 240, status: 'In stock' },
      { label: 'Medium', price: 260, status: 'In stock' },
      { label: 'Large', price: 280, status: 'Low stock' },
    ],
    photos: [],
    photoUrls: [],
    sample_photo: 'jersey',
    is_sample: true,
    active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    name: 'Sports Tracksuit',
    category: 'tracksuit',
    gender: 'Unisex',
    level: 'All levels',
    description: 'Full-zip jacket and matching joggers for sports days and cool mornings.',
    colour: 'Green & charcoal',
    material: 'Fleece-lined tricot',
    sizes: [
      { label: 'Small', price: 380, status: 'In stock' },
      { label: 'Medium', price: 410, status: 'In stock' },
      { label: 'Large', price: 440, status: 'In stock' },
    ],
    photos: [],
    photoUrls: [],
    sample_photo: 'tracksuit',
    is_sample: true,
    active: true,
  },
  {
    id: '00000000-0000-4000-8000-000000000106',
    name: 'PE Sports Kit',
    category: 'PE kit',
    gender: 'Unisex',
    level: 'All levels',
    description: 'Lightweight athletic shirt and shorts set for physical education.',
    colour: 'Green',
    material: 'Breathable mesh',
    sizes: [
      { label: 'Small', price: 210, status: 'In stock' },
      { label: 'Medium', price: 225, status: 'In stock' },
      { label: 'Large', price: 240, status: 'In stock' },
    ],
    photos: [],
    photoUrls: [],
    sample_photo: 'pe',
    is_sample: true,
    active: true,
  },
];

export const getShop = createServerFn({method:'GET'}).handler(async()=>{
 const key=process.env['SUPABASE_PUBLISHABLE_KEY'];const url=process.env['SUPABASE_URL'];
 if(!key||!url){
  return {items:sampleShopItems,settings:{...defaultSettings,website_url:'/'}};
 }
 const client=createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const h=new Headers(init?.headers);if(key.startsWith('sb_')&&h.get('Authorization')===`Bearer ${key}`)h.delete('Authorization');h.set('apikey',key);return fetch(input,{...init,headers:h});}}});
 const [products,settings]=await Promise.all([client.from('uniforms').select('*').eq('active',true).order('created_at'),client.from('uniform_shop_settings').select('*').eq('id',1).maybeSingle()]);
 if(products.error||settings.error)throw new Error('Unable to load the uniform shop');
 const paths=(products.data??[]).flatMap(p=>z.array(z.string()).parse(p.photos));
 const base=import.meta.env['VITE_SUPABASE_URL'];
 const {publicPhotoUrls}=await import('./photo-service.server');const signed=await publicPhotoUrls(paths,url,base);
 const items=(products.data??[]).map(p=>({...itemSchema.parse(p),id:p.id,photoUrls:z.array(z.string()).parse(p.photos).map(path=>signed.find(s=>s.path===path)?.url??'').filter(Boolean)})) as Item[];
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