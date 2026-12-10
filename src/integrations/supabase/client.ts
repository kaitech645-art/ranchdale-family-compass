// Browser and per-request Supabase clients with zero module-level server sessions.
import { createClient, type AuthChangeEvent, type Session } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

function cleanEnvValue(value: string | undefined): string {
  if (!value) return '';
  return value.trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

export function readSupabaseEnv() {
  const envProcess = typeof process !== 'undefined' ? process.env : undefined;
  const isServer = typeof window === 'undefined';
  const viteUrl = cleanEnvValue(import.meta.env['VITE_SUPABASE_URL']);
  const procUrl = cleanEnvValue(envProcess?.['SUPABASE_URL']);
  const viteKey = cleanEnvValue(
    import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] || import.meta.env['VITE_SUPABASE_ANON_KEY'],
  );
  const procKey = cleanEnvValue(
    envProcess?.['SUPABASE_PUBLISHABLE_KEY'] || envProcess?.['SUPABASE_ANON_KEY'],
  );
  return {
    url: isServer ? procUrl || viteUrl : viteUrl || procUrl,
    key: isServer ? procKey || viteKey : viteKey || procKey,
  };
}

function isPlaceholderValue(value: string): boolean {
  const v = value.toLowerCase();
  return (
    v.includes('your-') ||
    v.includes('your_') ||
    v.includes('placeholder') ||
    v.includes('changeme') ||
    v.includes('replace-me')
  );
}

export function hasSupabaseConfig(): boolean {
  const { url, key } = readSupabaseEnv();
  return Boolean(
    url &&
      key &&
      /^https?:\/\//i.test(url) &&
      !isPlaceholderValue(url) &&
      !isPlaceholderValue(key),
  );
}

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

function serverSupabaseUrl(publicUrl: string, supabaseKey: string): string | undefined {
  if (typeof window !== 'undefined' || typeof process === 'undefined') return undefined;
  const serverUrl = process.env['SUPABASE_URL']?.replace(/\/+$/, '');
  if (!serverUrl || serverUrl === publicUrl || process.env['SUPABASE_PUBLISHABLE_KEY'] !== supabaseKey) return undefined;
  return serverUrl;
}

export function createSupabaseFetch(supabaseUrl: string, supabaseKey: string): typeof fetch {
  const publicUrl = supabaseUrl.replace(/\/+$/, '');
  const serverUrl = serverSupabaseUrl(publicUrl, supabaseKey);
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
    if (serverUrl) {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url.startsWith(`${publicUrl}/`)) {
        const target = serverUrl + url.slice(publicUrl.length);
        const request = typeof input === 'string' || input instanceof URL ? target : new Request(target, input);
        return fetch(request, { ...init, headers });
      }
    }
    return fetch(input, { ...init, headers });
  };
}

/**
 * Create a fresh, stateless Supabase client for a single server request using
 * only the visitor's own access token (if present). Never shares session state.
 */
export function createPerRequestSupabaseClient(
  accessToken?: string,
  env?: { url?: string; key?: string },
): ReturnType<typeof createClient<Database>> {
  const fallback = readSupabaseEnv();
  const url = (env?.url ?? fallback.url).trim();
  const key = (env?.key ?? fallback.key).trim();

  if (!url || !key || !/^https?:\/\//i.test(url) || isPlaceholderValue(url) || isPlaceholderValue(key)) {
    throw new Error('Supabase environment variables are not configured.');
  }

  return createClient<Database>(url, key, {
    global: {
      fetch: createSupabaseFetch(url, key),
      ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {}),
    },
    auth: {
      storage: undefined,
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function createUnconfiguredQueryBuilder() {
  const err = { message: 'School database is not configured.', code: 'UNCONFIGURED', details: '', hint: '' };
  const result = { data: null, error: err, count: null, status: 503, statusText: 'Service Unavailable' };
  const builder: Record<string, unknown> = {
    then: (onfulfilled?: (value: unknown) => unknown, onrejected?: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(onfulfilled, onrejected),
    single: () => createUnconfiguredQueryBuilder(),
    maybeSingle: () => createUnconfiguredQueryBuilder(),
  };
  return new Proxy(builder, {
    get(target, prop) {
      if (prop in target) return target[prop as string];
      return () => builder;
    },
  });
}

function createUnconfiguredClient(): ReturnType<typeof createClient<Database>> {
  const configError = new Error('School portal connection is not configured.');
  return {
    auth: {
      getUser: async () => ({ data: { user: null }, error: configError }),
      getSession: async () => ({ data: { session: null }, error: configError }),
      onAuthStateChange: (callback: (event: AuthChangeEvent, session: Session | null) => void) => ({
        data: {
          subscription: {
            id: 'unconfigured',
            callback,
            unsubscribe: () => {},
          },
        },
      }),
      signInWithPassword: async () => ({ data: { user: null, session: null }, error: configError }),
      signUp: async () => ({ data: { user: null, session: null }, error: configError }),
      signOut: async () => ({ error: null }),
      resetPasswordForEmail: async () => ({ data: null, error: configError }),
      setSession: async () => ({ data: { user: null, session: null }, error: configError }),
      updateUser: async () => ({ data: { user: null }, error: configError }),
    },
    from: () => createUnconfiguredQueryBuilder(),
    rpc: async () => ({ data: null, error: { message: configError.message } }),
    storage: {
      from: () => ({
        createSignedUrl: async () => ({ data: null, error: configError }),
        createSignedUrls: async () => ({ data: null, error: configError }),
        upload: async () => ({ data: null, error: configError }),
        remove: async () => ({ data: null, error: configError }),
      }),
    },
  } as unknown as ReturnType<typeof createClient<Database>>;
}

function createBrowserSupabaseClient(): ReturnType<typeof createClient<Database>> {
  if (!hasSupabaseConfig()) {
    console.error('[Supabase] Supabase environment variables are not configured.');
    return createUnconfiguredClient();
  }
  const { url, key } = readSupabaseEnv();
  return createClient<Database>(url, key, {
    global: {
      fetch: createSupabaseFetch(url, key),
    },
    auth: {
      storage: brokeredPreviewStorage(),
      persistSession: true,
      autoRefreshToken: true,
    },
  });
}

let _browserSupabase: ReturnType<typeof createClient<Database>> | undefined;

// In the browser, keep one auth client for the signed-in tab.
// On the server, never reuse a module-level client or session across requests.
export const supabase = new Proxy({} as ReturnType<typeof createClient<Database>>, {
  get(_, prop, receiver) {
    if (typeof window === 'undefined') {
      const serverClient = hasSupabaseConfig()
        ? createPerRequestSupabaseClient()
        : createUnconfiguredClient();
      return Reflect.get(serverClient, prop, receiver);
    }
    if (!_browserSupabase) {
      _browserSupabase = createBrowserSupabaseClient();
    }
    return Reflect.get(_browserSupabase, prop, receiver);
  },
});
