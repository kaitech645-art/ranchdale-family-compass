import { z } from 'zod';
export const categories = ['shirt','skirt','trousers','jersey','tracksuit','PE kit','shoes','socks','bag','other'] as const;
export const genders = ['Boys','Girls','Unisex'] as const;
export const levels = ['Pre-Grade','Lower Primary','Upper Primary','All levels'] as const;
export const statuses = ['In stock','Low stock','Out of stock'] as const;
export const sizeSchema = z.object({label:z.string().trim().min(1),price:z.number().min(0),status:z.enum(statuses)});
export const itemSchema = z.object({id:z.string().uuid().optional(),name:z.string().trim().min(1),category:z.enum(categories),gender:z.enum(genders),level:z.enum(levels),description:z.string(),colour:z.string(),material:z.string(),sizes:z.array(sizeSchema).min(1).refine(s=>new Set(s.map(x=>x.label)).size===s.length,'Size labels must be unique'),photos:z.array(z.string()),sample_photo:z.string().nullable(),is_sample:z.boolean(),active:z.boolean()});
export type ItemInput = z.infer<typeof itemSchema>;
export type Size = z.infer<typeof sizeSchema>;
export type Item = ItemInput & {id:string; photoUrls:string[]};
export const settingsSchema = z.object({whatsapp_number:z.string().regex(/^(\+?260|0)\d{9}$/,'Enter a valid Zambian number'),airtel_name:z.string(),airtel_number:z.string().refine(v=>v==='' || /^(\+?260|0)\d{9}$/.test(v),'Enter a valid Zambian number'),collection_info:z.string(),size_guide:z.string(),website_url:z.string().trim().refine(v=>v===''||/^https?:\/\/\S+$/.test(v),'Enter a full web address starting with https://')});
export type ShopSettings = z.infer<typeof settingsSchema>;
export const defaultSettings: ShopSettings = {whatsapp_number:'+260972235211',airtel_name:'',airtel_number:'',collection_info:'',size_guide:'',website_url:'https://ranchdale-family-compass.lovable.app'};
export type EnquiryLine = {id:string;size:string;quantity:number};
export function stock(sizes:Size[]) {return sizes.some(s=>s.status==='In stock')?'In stock':sizes.some(s=>s.status==='Low stock')?'Low stock':'Out of stock';}
export function price(value:number) {return `K${value.toLocaleString('en-ZM',{maximumFractionDigits:2})}`;}
export function enquiryLines(lines:EnquiryLine[],items:Item[]) {
 return lines.flatMap(line=>{const item=items.find(i=>i.id===line.id);const size=item?.sizes.find(s=>s.label===line.size);if(!item||!size)return [];return [{...line,item,variant:size,available:item.active&&size.status!=='Out of stock'}];});
}
export function enquiryMessage(lines:ReturnType<typeof enquiryLines>) {const available=lines.filter(l=>l.available);return ["Hello Ranchdale Academy, I'd like to order:",...available.map(l=>`${l.quantity}x ${l.item.name} (size ${l.size}) ${price(l.variant.price)} each — ${price(l.quantity*l.variant.price)}`),`Total ${price(available.reduce((t,l)=>t+l.quantity*l.variant.price,0))}`,"Child's name and class: ___"].join('\n');}
export function shopHead(title:string,description:string) {return {meta:[{title:`${title} | Ranchdale Academy`},{name:'description',content:description},{property:'og:title',content:`${title} | Ranchdale Academy`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}