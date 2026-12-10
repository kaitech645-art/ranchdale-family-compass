// Global client function middleware to attach Supabase session token when available.
import { createMiddleware } from '@tanstack/react-start';
import { getOfflineDemoSession, supabase } from './client';

export const attachSupabaseAuth = createMiddleware({ type: 'function' }).client(
  async ({ next }) => {
    try {
      const offline = getOfflineDemoSession();
      if (offline) {
        return next({
          headers: { Authorization: `Bearer offline-demo-token:${offline.user.id}` },
        });
      }
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      return next({
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
    } catch {
      return next({ headers: {} });
    }
  },
);
