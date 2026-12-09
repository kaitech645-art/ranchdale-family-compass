import { createMiddleware } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { createClient, type JwtPayload, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { createMockSupabaseClient } from './client';
import { OFFLINE_DEMO_USER_ID } from '@/lib/admin/offline-data';

export interface SupabaseAuthContext {
  supabase: SupabaseClient<Database>;
  userId: string;
  claims: JwtPayload | null;
  isOffline: boolean;
}

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function createSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // New Supabase API keys are opaque strings, not bearer JWTs.
    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function offlineContext(): SupabaseAuthContext {
  return {
    supabase: createMockSupabaseClient(),
    userId: OFFLINE_DEMO_USER_ID,
    claims: null,
    isOffline: true,
  };
}

export const requireSupabaseAuth = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const SUPABASE_URL = (process.env['SUPABASE_URL'] || '').trim();
    const SUPABASE_PUBLISHABLE_KEY = (process.env['SUPABASE_PUBLISHABLE_KEY'] || '').trim();

    if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !/^https?:\/\//i.test(SUPABASE_URL)) {
      return next({ context: offlineContext() });
    }

    try {
      const request = getRequest();
      const authHeader = request?.headers?.get('authorization') ?? '';
      if (!authHeader.startsWith('Bearer ')) {
        return next({ context: offlineContext() });
      }

      const token = authHeader.slice('Bearer '.length).trim();
      if (!token || token === 'offline-demo-token' || token.split('.').length !== 3) {
        return next({ context: offlineContext() });
      }

      const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        global: {
          fetch: createSupabaseFetch(SUPABASE_PUBLISHABLE_KEY),
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
        auth: {
          storage: undefined,
          persistSession: false,
          autoRefreshToken: false,
        },
      });

      const { data, error } = await supabase.auth.getClaims(token);
      if (error || !data?.claims?.sub) {
        return next({ context: offlineContext() });
      }

      const context: SupabaseAuthContext = {
        supabase,
        userId: data.claims.sub,
        claims: data.claims,
        isOffline: false,
      };
      return next({ context });
    } catch {
      return next({ context: offlineContext() });
    }
  },
);
