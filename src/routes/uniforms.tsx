import { createFileRoute } from '@tanstack/react-router';
import { ShopLayout,ShopError,ShopMissing } from '@/components/shop/shared';
import { shopQuery } from '@/lib/shop/queries';
export const Route=createFileRoute('/uniforms')({loader:({context})=>context.queryClient.ensureQueryData(shopQuery),errorComponent:ShopError,notFoundComponent:ShopMissing,component:ShopLayout});
