// Server-side Supabase client with service role key (used only by trusted server-only photo signing when configured).
// Never store a module-level singleton across requests or fall back to mock data.
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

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

    if (isNewSupabaseApiKey(supabaseKey) && headers.get('Authorization') === `Bearer ${supabaseKey}`) {
      headers.delete('Authorization');
    }

    headers.set('apikey', supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

function createSupabaseAdminClient(): ReturnType<typeof createClient<Database>> {
  const SUPABASE_URL = (process.env['SUPABASE_URL'] || '').trim();
  const SUPABASE_SERVICE_ROLE_KEY = (process.env['SUPABASE_SERVICE_ROLE_KEY'] || '').trim();

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !/^https?:\/\//i.test(SUPABASE_URL)) {
    throw new Error('Supabase server photo signing credentials are not configured.');
  }

  return createClient<Database>(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    global: {
      fetch: createSupabaseFetch(SUPABASE_SERVICE_ROLE_KEY),
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

export const supabaseAdmin = new Proxy({} as ReturnType<typeof createClient<Database>>, {
  get(_, prop, receiver) {
    return Reflect.get(createSupabaseAdminClient(), prop, receiver);
  },
});
