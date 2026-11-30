import { createFileRoute } from '@tanstack/react-router';
import { Reports } from '@/components/shop/Reports';
import { reportsQuery } from '@/lib/shop/report-queries';
import { adminHead } from '@/lib/admin/page';
import { Pending, ModuleError, Missing } from '@/components/admin/shared';
export const Route=createFileRoute('/_authenticated/staff_/reports')({
 validateSearch:(search:Record<string,unknown>):{month?:string;period?:string}=>({...(typeof search['month']==='string'?{month:search['month']}:{}),...(typeof search['period']==='string'?{period:search['period']}:{})}),
 loaderDeps:({search})=>({month:search.month}),
 head:()=>adminHead('Uniform orders & sales reports'),
 loader:({context,deps})=>context.queryClient.ensureQueryData(reportsQuery(deps.month)),
 component:Reports,pendingComponent:Pending,errorComponent:ModuleError,notFoundComponent:Missing,
});