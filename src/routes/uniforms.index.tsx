import { createFileRoute } from '@tanstack/react-router';
import { Catalogue } from '@/components/shop/Catalogue';
import { shopHead } from '@/lib/shop/model';
export const Route=createFileRoute('/uniforms/')({head:()=>shopHead('Uniform Shop','Browse Ranchdale Academy uniforms, choose sizes and enquire on WhatsApp. Collect at school in Lusaka.'),component:Catalogue});