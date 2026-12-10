// Client & SSR Supabase helper with automatic offline fallback.
import { createClient, type AuthChangeEvent, type Session, type User } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';
import {
  authenticateOfflineParent,
  offlineUserIdFor,
  registerOfflineParent,
} from '@/lib/shop/offline-parent-store';

const OFFLINE_AUTH_STORAGE_KEY = 'ranchdale-offline-auth';
const offlineListeners = new Set<(event: AuthChangeEvent, session: Session | null) => void>();

function readSupabaseEnv() {
  const envProcess = typeof process !== 'undefined' ? process.env : undefined;
  const url = (
    import.meta.env['VITE_SUPABASE_URL'] ||
    envProcess?.['SUPABASE_URL'] ||
    ''
  ).trim();
  const key = (
    import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] ||
    envProcess?.['SUPABASE_PUBLISHABLE_KEY'] ||
    ''
  ).trim();
  return { url, key };
}

function isPlaceholderValue(value: string): boolean {
  const v = value.toLowerCase();
  return (
    v.includes('your-') ||
    v.includes('your_') ||
    v.includes('placeholder') ||
    v.includes('changeme') ||
    v.includes('replace-me') ||
    v.includes('example.supabase.co') ||
    v === 'anon-key' ||
    v === 'public-anon-key'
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

export function isConnectionError(error: unknown): boolean {
  if (!error) return false;
  const msg = (
    error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null && 'message' in error
        ? String((error as { message: unknown }).message)
        : String(error)
  ).toLowerCase();
  const status =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status: unknown }).status)
      : NaN;
  const name =
    error instanceof Error
      ? error.name.toLowerCase()
      : typeof error === 'object' && error !== null && 'name' in error
        ? String((error as { name: unknown }).name).toLowerCase()
        : '';

  if (
    name.includes('retryable') ||
    msg.includes('invalid api key') ||
    msg.includes('invalid_api_key') ||
    msg.includes('no api key') ||
    msg.includes('api key') ||
    msg.includes('apikey') ||
    msg.includes('invalid jwt') ||
    msg.includes('fetch') ||
    msg.includes('network') ||
    msg.includes('econnrefused') ||
    msg.includes('enotfound') ||
    msg.includes('timeout') ||
    msg.includes('failed to connect') ||
    msg.includes('not configured') ||
    msg.includes('project not found') ||
    msg.includes('tenant not found') ||
    msg.includes('service unavailable') ||
    msg.includes('bad gateway')
  ) {
    return true;
  }

  if (Number.isFinite(status) && (status === 0 || status === 401 || status === 403 || status === 404 || status >= 500)) {
    return true;
  }

  return false;
}

export type OfflineSignInInput =
  | string
  | {
      email: string;
      userId?: string | undefined;
      fullName?: string | undefined;
    };

function normalizeOfflineInput(input: OfflineSignInInput) {
  if (typeof input === 'string') {
    const email = input.trim() || 'demo@ranchdale.academy';
    return { email, userId: offlineUserIdFor(email), fullName: '' };
  }
  const email = input.email.trim() || 'demo@ranchdale.academy';
  return {
    email,
    userId: input.userId || offlineUserIdFor(email),
    fullName: (input.fullName ?? '').trim(),
  };
}

function buildOfflineSession(input: OfflineSignInInput): Session {
  const now = Math.floor(Date.now() / 1000);
  const { email, userId, fullName } = normalizeOfflineInput(input);
  const user: User = {
    id: userId,
    aud: 'authenticated',
    role: 'authenticated',
    email,
    app_metadata: { provider: 'offline', providers: ['offline'] },
    user_metadata: { full_name: fullName || 'Ranchdale User' },
    created_at: new Date().toISOString(),
  };
  return {
    access_token: 'offline-demo-token',
    refresh_token: 'offline-demo-refresh',
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: now + 3600,
    user,
  };
}

function readOfflineSession(): Session | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(OFFLINE_AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session | null;
    return parsed?.user ? parsed : null;
  } catch {
    return null;
  }
}

function writeOfflineSession(session: Session | null) {
  if (typeof window === 'undefined') return;
  try {
    if (session) {
      window.localStorage.setItem(OFFLINE_AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(OFFLINE_AUTH_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function notifyOfflineListeners(event: AuthChangeEvent, session: Session | null) {
  for (const listener of offlineListeners) {
    try {
      listener(event, session);
    } catch {
      // ignore listener errors
    }
  }
}

export function getOfflineDemoSession(): Session | null {
  return readOfflineSession();
}

export function signInOfflineDemo(input: OfflineSignInInput = 'demo@ranchdale.academy'): Session {
  const session = buildOfflineSession(input);
  writeOfflineSession(session);
  notifyOfflineListeners('SIGNED_IN', session);
  return session;
}

export function signOutOfflineDemo(): void {
  writeOfflineSession(null);
  notifyOfflineListeners('SIGNED_OUT', null);
}

export function subscribeOfflineAuth(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  offlineListeners.add(callback);
  return () => {
    offlineListeners.delete(callback);
  };
}

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith('sb_publishable_') || value.startsWith('sb_secret_');
}

// The public URL can be reachable only from the browser, so server requests go to the runtime URL of the same backend.
function serverSupabaseUrl(publicUrl: string, supabaseKey: string): string | undefined {
  if (typeof window !== 'undefined' || typeof process === 'undefined') return undefined;
  const serverUrl = process.env['SUPABASE_URL']?.replace(/\/+$/, '');
  if (!serverUrl || serverUrl === publicUrl || process.env['SUPABASE_PUBLISHABLE_KEY'] !== supabaseKey) return undefined;
  return serverUrl;
}

function createSupabaseFetch(supabaseUrl: string, supabaseKey: string): typeof fetch {
  const publicUrl = supabaseUrl.replace(/\/+$/, '');
  const serverUrl = serverSupabaseUrl(publicUrl, supabaseKey);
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

export function createMockQueryBuilder(singleResult = false) {
  const result = singleResult
    ? { data: null, error: null, count: null, status: 200, statusText: 'OK' }
    : { data: [], error: null, count: 0, status: 200, statusText: 'OK' };
  const builder: Record<string, unknown> = {
    then: (onfulfilled?: (value: unknown) => unknown, onrejected?: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(onfulfilled, onrejected),
    single: () => createMockQueryBuilder(true),
    maybeSingle: () => createMockQueryBuilder(true),
  };
  return new Proxy(builder, {
    get(target, prop) {
      if (prop in target) return target[prop as string];
      return () => builder;
    },
  });
}

export function createMockSupabaseClient(): ReturnType<typeof createClient<Database>> {
  const uploadedUrls = new Map<string, string>();

  return {
    auth: {
      getUser: async () => {
        const session = readOfflineSession();
        return { data: { user: session?.user ?? null }, error: null };
      },
      getSession: async () => {
        const session = readOfflineSession();
        return { data: { session }, error: null };
      },
      onAuthStateChange: (callback: (event: AuthChangeEvent, session: Session | null) => void) => {
        const unsubscribe = subscribeOfflineAuth(callback);
        return {
          data: {
            subscription: {
              id: 'mock',
              callback,
              unsubscribe,
            },
          },
        };
      },
      signInWithPassword: async ({ email, password }: { email: string; password?: string }) => {
        const account = authenticateOfflineParent({
          identifier: email,
          ...(password !== undefined ? { password } : {}),
        });
        const session = signInOfflineDemo({
          email: account.email || email,
          userId: account.userId,
          fullName: account.fullName,
        });
        return { data: { user: session.user, session }, error: null };
      },
      signUp: async ({
        email,
        password,
        options,
      }: {
        email: string;
        password?: string;
        options?: { data?: { full_name?: string; whatsapp?: string } };
      }) => {
        const account = registerOfflineParent({
          email,
          password: password ?? '',
          ...(options?.data?.full_name !== undefined ? { fullName: options.data.full_name } : {}),
          ...(options?.data?.whatsapp !== undefined ? { whatsapp: options.data.whatsapp } : {}),
        });
        const session = signInOfflineDemo({
          email: account.email,
          userId: account.userId,
          fullName: account.fullName,
        });
        return { data: { user: session.user, session }, error: null };
      },
      signOut: async () => {
        signOutOfflineDemo();
        return { error: null };
      },
      resetPasswordForEmail: async () => ({
        data: {},
        error: null,
      }),
      setSession: async () => {
        const session = readOfflineSession() ?? signInOfflineDemo('demo@ranchdale.academy');
        return { data: { user: session.user, session }, error: null };
      },
      updateUser: async (attributes: { email?: string }) => {
        const current = readOfflineSession() ?? buildOfflineSession('demo@ranchdale.academy');
        const nextEmail = attributes.email ?? current.user.email;
        const next: Session = {
          ...current,
          user: {
            ...current.user,
            ...(nextEmail ? { email: nextEmail } : {}),
          },
        };
        writeOfflineSession(next);
        notifyOfflineListeners('USER_UPDATED', next);
        return { data: { user: next.user }, error: null };
      },
    },
    from: () => createMockQueryBuilder(false),
    rpc: async () => ({ data: null, error: null, count: null, status: 200, statusText: 'OK' }),
    storage: {
      from: () => ({
        createSignedUrl: async (path: string) => ({
          data: { signedUrl: uploadedUrls.get(path) ?? '' },
          error: null,
        }),
        createSignedUrls: async (paths: string[]) => ({
          data: paths.map((p) => ({ path: p, signedUrl: uploadedUrls.get(p) ?? '', error: null })),
          error: null,
        }),
        upload: async (path: string, file?: Blob) => {
          if (file && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
            try {
              uploadedUrls.set(path, URL.createObjectURL(file));
            } catch {
              // ignore preview errors
            }
          }
          return { data: { path, id: path, fullPath: path }, error: null };
        },
        remove: async (paths: string[]) => {
          for (const p of paths) uploadedUrls.delete(p);
          return { data: [], error: null };
        },
      }),
    },
  } as unknown as ReturnType<typeof createClient<Database>>;
}

function createSupabaseClient() {
  const { url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY } = readSupabaseEnv();

  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !/^https?:\/\//i.test(SUPABASE_URL)) {
    console.warn('[AI Studio] Supabase env vars not configured — using offline mock client');
    return createMockSupabaseClient();
  }

  try {
    return createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      global: {
        fetch: createSupabaseFetch(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY),
      },
      auth: {
        storage: brokeredPreviewStorage(),
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  } catch (error) {
    console.warn('[AI Studio] Failed to initialize Supabase client — using offline mock client:', error);
    return createMockSupabaseClient();
  }
}

let _supabase: ReturnType<typeof createSupabaseClient> | undefined;

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";
export const supabase = new Proxy({} as ReturnType<typeof createSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_supabase) _supabase = createSupabaseClient();
    return Reflect.get(_supabase, prop, receiver);
  },
});
