import { createFileRoute } from '@tanstack/react-router';
import { Ordering } from '@/components/shop/Ordering';
import { shopHead } from '@/lib/shop/model';
export const Route=createFileRoute('/uniforms/how-to-order')({head:()=>shopHead('How to order uniforms','Order uniforms on WhatsApp, confirm availability, pay by Airtel Money and collect at Ranchdale Academy.'),component:Ordering});