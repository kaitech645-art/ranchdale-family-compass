import { createFileRoute } from '@tanstack/react-router';
import { Catalogue } from '@/components/shop/Catalogue';
import { shopHead } from '@/lib/shop/model';
export const Route=createFileRoute('/uniforms/')({validateSearch:(search:Record<string,unknown>):{q?:string}=>typeof search['q']==='string'?{q:search['q']}:{},head:()=>shopHead('Uniform Shop','Browse Ranchdale Academy uniforms, choose sizes and enquire on WhatsApp. Collect at school in Lusaka.'),component:Catalogue});