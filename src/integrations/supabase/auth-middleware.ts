import { createMiddleware } from '@tanstack/react-start';
import { getRequest, setResponseHeader } from '@tanstack/react-start/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { createPerRequestSupabaseClient } from './client';

export interface SupabaseAuthContext {
  supabase: SupabaseClient<Database>;
  userId: string;
  userEmail: string;
}

export async function authenticateVisitorRequest(
  authHeader: string,
  env?: { url?: string; key?: string },
): Promise<SupabaseAuthContext> {
  if (!authHeader.startsWith('Bearer ')) {
    throw new Error('Unauthorized');
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    throw new Error('Unauthorized');
  }

  const supabase = createPerRequestSupabaseClient(token, env);
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user?.id) {
    throw new Error('Unauthorized');
  }

  return {
    supabase,
    userId: data.user.id,
    userEmail: data.user.email ?? '',
  };
}

export const requireSupabaseAuth = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    setResponseHeader('Cache-Control', 'private, no-store');
    setResponseHeader('Pragma', 'no-cache');

    const request = getRequest();
    const authHeader = request?.headers?.get('authorization') ?? '';
    const context = await authenticateVisitorRequest(authHeader);

    return next({ context });
  },
);
