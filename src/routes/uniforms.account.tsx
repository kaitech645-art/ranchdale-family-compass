import { createFileRoute } from '@tanstack/react-router';
import { Account } from '@/components/shop/Account';
import { shopHead } from '@/lib/shop/model';
export const Route=createFileRoute('/uniforms/account')({head:()=>shopHead('My uniform account','Sign in to your Ranchdale Academy parent account and manage your saved children.'),component:Account});
