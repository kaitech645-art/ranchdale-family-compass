import { createFileRoute, isRedirect, redirect, Outlet } from '@tanstack/react-router';
import { getOfflineDemoSession, hasSupabaseConfig, isConnectionError, supabase } from '@/integrations/supabase/client';
import { serverAuthStatusQuery } from '@/lib/admin/auth-status';
import { AdminShell } from '@/components/admin/AdminShell';

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async ({ context }) => {
    if (!hasSupabaseConfig() || getOfflineDemoSession()) {
      return { offline: true };
    }
    try {
      const [authResult, serverStatus] = await Promise.all([
        supabase.auth.getUser(),
        context.queryClient.ensureQueryData(serverAuthStatusQuery),
      ]);
      if (authResult.data.user) {
        return { offline: false };
      }
      if (!serverStatus.configured || (authResult.error && isConnectionError(authResult.error))) {
        return { offline: true };
      }
      throw redirect({ to: '/auth' });
    } catch (err) {
      if (isRedirect(err)) throw err;
      return { offline: true };
    }
  },
  component: () => (
    <AdminShell>
      <Outlet />
    </AdminShell>
  ),
});
