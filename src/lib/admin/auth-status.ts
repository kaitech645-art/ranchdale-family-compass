import { createServerFn } from '@tanstack/react-start';
import { queryOptions } from '@tanstack/react-query';

export const getServerAuthStatus = createServerFn({ method: 'GET' }).handler(async () => {
  const url = (process.env['SUPABASE_URL'] || '').trim();
  const key = (process.env['SUPABASE_PUBLISHABLE_KEY'] || '').trim();
  return {
    configured: Boolean(url && key && /^https?:\/\//i.test(url)),
  };
});

export const serverAuthStatusQuery = queryOptions({
  queryKey: ['server-auth-status'],
  staleTime: 60_000,
  queryFn: async () => {
    try {
      return await getServerAuthStatus();
    } catch {
      return { configured: false };
    }
  },
});
