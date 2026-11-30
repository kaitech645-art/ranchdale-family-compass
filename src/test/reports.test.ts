import { describe, expect, it } from 'vitest';
import { chartSeries, comparison, inPeriod, lusakaDate, metrics, salesBreakdowns, schoolLevel, shiftMonth, type ReportOrder } from '@/lib/shop/reports';
import { reportCSV } from '@/lib/shop/report-export';
import { canManageShop, canReadOrders, canView, canEdit } from '@/lib/admin/roles';
const order=(status:string,total=120,date='2026-11-10T08:00:00Z'):ReportOrder=>({id:status,order_number:'RA-0001',created_at:date,parent_name:'Parent',child_name:'Child',child_level:'Lower Primary',child_gender:'Boy',items:[{id:'shirt',name:'Shirt',size:'10',quantity:2,price:60}],total,status});
describe('Monthly uniform reports',()=>{
 it('counts only Payment received, Ready for collection and Collected as sales',()=>{expect(metrics(['Awaiting payment','Payment received','Ready for collection','Collected','Cancelled'].map(s=>order(s))).sales).toBe(360);});
 it('counts all placed orders including awaiting payment and cancelled',()=>{expect(metrics(['Awaiting payment','Cancelled','Collected'].map(s=>order(s))).orders).toBe(3);});
 it('shows awaiting-payment count and value separately',()=>{const result=metrics([order('Awaiting payment',240),order('Awaiting payment',120),order('Collected',100)]);expect(result.awaiting).toBe(2);expect(result.awaitingValue).toBe(360);});
 it('counts cancelled orders',()=>{expect(metrics([order('Cancelled'),order('Awaiting payment')]).cancelled).toBe(1);});
 it('uses paid orders for average order value',()=>{expect(metrics([order('Payment received',200),order('Collected',100),order('Cancelled',900)]).average).toBe(150);});
 it('counts collected orders only',()=>{expect(metrics([order('Collected'),order('Ready for collection')]).collected).toBe(1);});
 it('groups dates in Africa/Lusaka at a UTC month boundary',()=>{const o=order('Collected',120,'2026-10-31T22:30:00Z');expect(lusakaDate(o.created_at)).toBe('2026-11-01');expect(inPeriod(o,'2026-11')).toBe(true);expect(inPeriod(o,'2026-10')).toBe(false);});
 it('keeps the preceding UTC evening on the correct Lusaka day',()=>{expect(lusakaDate('2026-10-31T21:59:59Z')).toBe('2026-10-31');});
 it('includes January through selected month for year to date',()=>{expect(inPeriod(order('Collected',10,'2026-01-01T00:00:00Z'),'2026-11',true)).toBe(true);expect(inPeriod(order('Collected',10,'2026-12-01T00:00:00Z'),'2026-11',true)).toBe(false);});
 it('reports up and down comparisons with concrete percentages',()=>{expect(comparison(150,100)).toEqual({direction:'up',percent:50});expect(comparison(75,100)).toEqual({direction:'down',percent:25});});
 it('does not invent a percentage when previous month has no orders',()=>{expect(comparison(10,0)).toEqual({direction:'up',percent:null});expect(comparison(0,0).percent).toBe(0);});
 it('sums sold quantities and historical prices by uniform and size',()=>{const rows=salesBreakdowns([order('Collected'),order('Payment received'),order('Awaiting payment')]);expect(rows.products).toEqual([{name:'Shirt',quantity:4,sales:240}]);expect(rows.sizes).toEqual([{name:'10',quantity:4,sales:240}]);});
 it('shows existing Grade 2 orders under Lower Primary without losing unknown levels',()=>{expect(schoolLevel('Grade 2')).toBe('Lower Primary');expect(schoolLevel('Grade 7')).toBe('Upper Primary');expect(schoolLevel('Unknown')).toBe('Other / unspecified');});
 it('fills all days and twelve calendar months and respects Lusaka dates',()=>{const series=chartSeries([order('Collected',120,'2026-10-31T22:30:00Z')],'2026-11');expect(series.daily).toHaveLength(30);expect(series.monthly).toHaveLength(12);expect(series.daily[0]?.sales).toBe(120);expect(series.monthly[10]?.orders).toBe(1);});
 it('previous and next month cross year boundaries',()=>{expect(shiftMonth('2026-01',-1)).toBe('2025-12');expect(shiftMonth('2026-12',1)).toBe('2027-01');});
 it('exports existing orders with Lusaka date and all requested fields',()=>{const csv=reportCSV([order('Awaiting payment',120,'2026-10-31T22:30:00Z')]);expect(csv).toContain('RA-0001,2026-11-01,Parent,Child,Lower Primary,2x Shirt (size 10) K60 each,120,Awaiting payment');});
});
describe('Director permissions',()=>{
 it('allows a Director to view Reports',()=>{expect(canView(['director'],'reports')).toBe(true);});
 it('allows a Director to view Orders',()=>{expect(canReadOrders(['director'])).toBe(true);});
 it('does not allow a Director to manage uniforms or shop settings',()=>{expect(canManageShop(['director'])).toBe(false);expect(canView(['director'],'settings')).toBe(false);expect(canEdit(['director'],'staff')).toBe(false);});
 it('never grants parents reports or staff order access',()=>{expect(canView([],'reports')).toBe(false);expect(canReadOrders([])).toBe(false);});
});