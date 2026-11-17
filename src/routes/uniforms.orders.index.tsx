import { createFileRoute } from '@tanstack/react-router';
import { ParentOrders } from '@/components/shop/Orders';
import { shopHead } from '@/lib/shop/model';
export const Route=createFileRoute('/uniforms/orders/')({head:()=>shopHead('My uniform orders','Your private Ranchdale Academy orders and collection status.'),component:ParentOrders});
