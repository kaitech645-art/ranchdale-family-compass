import { parseOrderItems, type OrderItem } from './model';

export type ReportOrder = { id:string; order_number:string; created_at:string; parent_name:string; child_name:string; child_level:string; child_gender:string; items:OrderItem[]; total:number; status:string };
export const PAID_STATUSES = ['Payment received', 'Ready for collection', 'Collected'];
export function lusakaDate(value:string | Date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone:'Africa/Lusaka', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(new Date(value));
  const part = (type:string) => parts.find(p => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}
export function shiftMonth(month:string, offset:number) {
  const [year, number] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 2026, (number ?? 1) - 1 + offset, 1));
  return date.toISOString().slice(0,7);
}
export function monthLabel(month:string) { return new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${month}-01T00:00:00Z`)); }
export function inPeriod(order:ReportOrder, month:string, ytd=false) {
  const date = lusakaDate(order.created_at);
  return ytd ? date >= `${month.slice(0,4)}-01-01` && date < `${shiftMonth(month,1)}-01` : date.slice(0,7) === month;
}
export function metrics(orders:ReportOrder[]) {
  const paid = orders.filter(o => PAID_STATUSES.includes(o.status));
  const waiting = orders.filter(o => o.status === 'Awaiting payment');
  const sales = paid.reduce((sum,o) => sum + Number(o.total),0);
  return {orders:orders.length, sales, awaiting:waiting.length, awaitingValue:waiting.reduce((sum,o) => sum+Number(o.total),0), cancelled:orders.filter(o => o.status === 'Cancelled').length, average:paid.length ? sales / paid.length : 0, collected:orders.filter(o => o.status === 'Collected').length};
}
export function comparison(current:number, previous:number) {
  if (previous === 0) return current === 0 ? { direction:'flat', percent:0 } : { direction:'up', percent:null };
  return { direction:current > previous ? 'up' : current < previous ? 'down' : 'flat', percent:Math.abs((current-previous)/previous*100) };
}
export function schoolLevel(value:string) {
  const normalized=value.toLowerCase().trim();
  if (normalized.includes('pre') || normalized.includes('baby') || normalized.includes('reception')) return 'Pre-Grade';
  if (normalized.includes('lower')) return 'Lower Primary';
  if (normalized.includes('upper')) return 'Upper Primary';
  const grade=Number(normalized.match(/^(?:grade\s*)?([1-7])\b/)?.[1]);
  return grade >= 1 && grade <= 4 ? 'Lower Primary' : grade >= 5 && grade <= 7 ? 'Upper Primary' : 'Other / unspecified';
}
type Breakdown = {name:string; quantity:number; sales:number};
export function salesBreakdowns(orders:ReportOrder[]) {
  const products=new Map<string,Breakdown>(); const sizes=new Map<string,Breakdown>();
  for (const order of orders.filter(o => PAID_STATUSES.includes(o.status))) {
    for (const item of parseOrderItems(order.items)) {
      for (const [map,key,name] of [[products,item.id,item.name],[sizes,item.size,item.size]] as const) {
        const row=map.get(key) ?? {name,quantity:0,sales:0};
        row.quantity+=item.quantity; row.sales+=item.quantity*item.price; map.set(key,row);
      }
    }
  }
  const sorted=(map:Map<string,Breakdown>) => [...map.values()].sort((a,b)=>b.quantity-a.quantity || b.sales-a.sales);
  return {products:sorted(products),sizes:sorted(sizes)};
}
export function orderBreakdown(orders:ReportOrder[], key:(o:ReportOrder)=>string, names:string[]=[]) {
  const map=new Map(names.map(name=>[name,{name,orders:0,sales:0}]));
  for (const order of orders) {const name=key(order); const row=map.get(name) ?? {name,orders:0,sales:0}; row.orders++; if(PAID_STATUSES.includes(order.status))row.sales+=Number(order.total); map.set(name,row);}
  return [...map.values()];
}
export function chartSeries(orders:ReportOrder[],month:string,ytd=false) {
  const days=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
  const daily=Array.from({length:days},(_,i)=>{const date=`${month}-${String(i+1).padStart(2,'0')}`;return {label:String(i+1),...metrics(orders.filter(o=>lusakaDate(o.created_at)===date))};});
  const monthly=Array.from({length:12},(_,i)=>{const m=`${month.slice(0,4)}-${String(i+1).padStart(2,'0')}`;return {label:new Intl.DateTimeFormat('en-GB',{month:'short',timeZone:'UTC'}).format(new Date(`${m}-01T00:00:00Z`)),...metrics(orders.filter(o=>inPeriod(o,m)))};});
  return {daily: ytd ? monthly.slice(0,Number(month.slice(5,7))) : daily,monthly};
}