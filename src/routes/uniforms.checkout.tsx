import { createFileRoute } from '@tanstack/react-router';
import { Checkout } from '@/components/shop/Orders';
import { shopHead } from '@/lib/shop/model';
export const Route=createFileRoute('/uniforms/checkout')({head:()=>shopHead('Place uniform order','Place a private Ranchdale Academy uniform order for your child. Payment is manual by Airtel Money.'),component:Checkout});
