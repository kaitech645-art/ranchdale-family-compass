import { toCSV } from '@/lib/admin/csv';
import { parseOrderItems } from './model';
import { lusakaDate, type ReportOrder } from './reports';
export function reportCSV(orders:ReportOrder[]) {
 const safe=(value:string|number)=>typeof value==='string' && /^[\s]*[=+@-]/.test(value)?`'${value}`:value;
 return toCSV(['Order number','Date (Africa/Lusaka)','Parent name','Child','Level','Items','Total (K)','Status'],orders.map(o=>[o.order_number,lusakaDate(o.created_at),o.parent_name,o.child_name,o.child_level,parseOrderItems(o.items).map(i=>`${i.quantity}x ${i.name} (size ${i.size}) K${i.price} each`).join('; '),o.total,o.status].map(safe)));
}