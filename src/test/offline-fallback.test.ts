import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  getOfflineDemoSession,
  hasSupabaseConfig,
  isConnectionError,
  signInOfflineDemo,
  signOutOfflineDemo,
} from '@/integrations/supabase/client';
import { meQuery } from '@/lib/admin/queries';

afterEach(() => {
  signOutOfflineDemo();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Supabase config & connection error detection', () => {
  it('treats missing or placeholder env vars as unconfigured', () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    expect(hasSupabaseConfig()).toBe(false);

    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'your-anon-key');
    expect(hasSupabaseConfig()).toBe(false);

    vi.stubEnv('VITE_SUPABASE_URL', 'https://placeholder.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_123456');
    expect(hasSupabaseConfig()).toBe(false);

    vi.stubEnv('VITE_SUPABASE_URL', 'https://ranchdale-school.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_123456');
    expect(hasSupabaseConfig()).toBe(true);
  });

  it('recognizes Invalid API key and network/auth-config errors as fallback triggers', () => {
    expect(isConnectionError({ message: 'Invalid API key', status: 401 })).toBe(true);
    expect(isConnectionError({ message: 'No API key found in request' })).toBe(true);
    expect(isConnectionError(new TypeError('Failed to fetch'))).toBe(true);
    expect(isConnectionError({ message: 'Invalid login credentials', status: 400 })).toBe(false);
  });
});

describe('Offline local admin session', () => {
  it('persists local admin session and resolves super_admin meQuery without hitting Supabase', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://ranchdale-school.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_123456');

    const session = signInOfflineDemo('headteacher@ranchdale.academy');
    expect(session.user.email).toBe('headteacher@ranchdale.academy');
    expect(getOfflineDemoSession()?.user.email).toBe('headteacher@ranchdale.academy');

    const client = new QueryClient();
    const me = await client.fetchQuery(meQuery);
    expect(me.email).toBe('headteacher@ranchdale.academy');
    expect(me.roles).toContain('super_admin');

    signOutOfflineDemo();
    expect(getOfflineDemoSession()).toBeNull();
  });
});
