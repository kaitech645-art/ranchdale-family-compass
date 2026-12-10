import { createFileRoute, redirect, Outlet } from '@tanstack/react-router';
import { hasSupabaseConfig, supabase } from '@/integrations/supabase/client';
import { AdminShell } from '@/components/admin/AdminShell';

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async () => {
    if (!hasSupabaseConfig()) {
      throw redirect({ to: '/staff/login' });
    }
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) {
      throw redirect({ to: '/staff/login' });
    }
  },
  component: () => (
    <AdminShell>
      <Outlet />
    </AdminShell>
  ),
});
