import { createFileRoute } from '@tanstack/react-router';
import { ShopLayout,ShopError,ShopMissing } from '@/components/shop/shared';
import { shopHead } from '@/lib/shop/model';
import { shopQuery } from '@/lib/shop/queries';
export const Route=createFileRoute('/uniforms')({head:()=>shopHead('School uniform collection','Ranchdale Academy uniform collection and WhatsApp enquiries.'),loader:({context})=>context.queryClient.ensureQueryData(shopQuery),errorComponent:ShopError,notFoundComponent:ShopMissing,component:ShopLayout});
