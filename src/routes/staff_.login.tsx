import { createFileRoute } from '@tanstack/react-router';
import { Auth } from './auth';
import { adminHead } from '@/lib/admin/page';
export const Route=createFileRoute('/staff_/login')({head:()=>adminHead('Staff login'),component:Auth});
