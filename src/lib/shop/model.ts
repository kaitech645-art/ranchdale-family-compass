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
export function shopHead(title:string,description:string) {return {meta:[{title:`${title} | Ranchdale Academy`},{name:'description',content:description},{property:'og:title',content:`${title} | Ranchdale Academy`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]};}export const orderStatuses = ['Awaiting payment','Payment received','Ready for collection','Collected','Cancelled'] as const;
export type OrderStatus = typeof orderStatuses[number];
export const orderItemSchema = z.object({id:z.string(),name:z.string(),size:z.string(),quantity:z.number(),price:z.number()});
export type OrderItem = z.infer<typeof orderItemSchema>;
export type OrderSummary = {order_number:string;parent_name:string;child_name:string;total:number;items:OrderItem[]};
export function parseOrderItems(value:unknown):OrderItem[] {return z.array(orderItemSchema).catch([]).parse(value);}
export const parentProfileSchema=z.object({full_name:z.string().trim().min(1).max(120),whatsapp:z.string().regex(/^(\+?260|0)\d{9}$/,'Enter a valid Zambian WhatsApp number')});
export const childSchema=z.object({id:z.string().uuid().optional(),name:z.string().trim().min(1).max(120),level:z.string().trim().min(1).max(80),gender:z.enum(['Boy','Girl'])});
export const orderLinesSchema=z.array(z.object({id:z.string().uuid(),size:z.string().min(1),quantity:z.number().int().min(1).max(50)})).min(1).max(40);
export function canParentCancel(status:string) {return status==='Awaiting payment';}
export function orderWhatsappMessage(order:OrderSummary,kind:'order'|'proof') {
 const head=kind==='order'?`Hello Ranchdale Academy, I have placed uniform order ${order.order_number}.`:`Hello Ranchdale Academy, here is my proof of payment for uniform order ${order.order_number}.`;
 const lines=kind==='order'?order.items.map(i=>`${i.quantity}x ${i.name} (size ${i.size}) ${price(i.price)} each`):[];
 return [head,...lines,`Parent: ${order.parent_name}`,`Child: ${order.child_name}`,`Total: ${price(order.total)}`].join('\n');
}
