import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  getOfflineDemoSession,
  hasSupabaseConfig,
  isConnectionError,
  signInOfflineDemo,
  signOutOfflineDemo,
} from '@/integrations/supabase/client';
import { getOfflineReports, getOfflineStaffOrders, offlineDemoMe } from '@/lib/admin/offline-data';
import { meQuery } from '@/lib/admin/queries';
import {
  OFFLINE_PARENTS_STORAGE_KEY,
  OFFLINE_STAFF_ORDER_UPDATES_KEY,
  authenticateOfflineParent,
  cancelStoredOrder,
  deleteStoredChild,
  getStoredParentAccount,
  getStoredParentOrders,
  listAllStoredParentData,
  mergeReportsWithLocalStorage,
  mergeStaffOrdersWithLocalStorage,
  placeStoredOrder,
  registerOfflineParent,
  saveStoredChild,
  saveStoredParentProfile,
  updateStoredStaffOrder,
} from '@/lib/shop/offline-parent-store';
import { sampleShopItems } from '@/lib/shop/sample-shop';

afterEach(() => {
  signOutOfflineDemo();
  window.localStorage.removeItem(OFFLINE_PARENTS_STORAGE_KEY);
  window.localStorage.removeItem(OFFLINE_STAFF_ORDER_UPDATES_KEY);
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
    expect(session.user.id).not.toBe(offlineDemoMe.id);

    const client = new QueryClient();
    const me = await client.fetchQuery(meQuery);
    expect(me.email).toBe('headteacher@ranchdale.academy');
    expect(me.roles).toContain('super_admin');

    signOutOfflineDemo();
    expect(getOfflineDemoSession()).toBeNull();
  });
});

describe('Offline Parent Account localStorage persistence', () => {
  it('registers a new parent with exact details, empty children [], and never falls back to Mary Banda or Joseph', () => {
    const account = registerOfflineParent({
      email: 'chanda@example.com',
      password: 'password123',
      fullName: 'Chanda Phiri',
      whatsapp: '+260971112233',
    });

    const loaded = getStoredParentAccount(account.userId);
    expect(loaded.profile?.full_name).toBe('Chanda Phiri');
    expect(loaded.profile?.whatsapp).toBe('+260971112233');
    expect(loaded.children).toEqual([]);
    expect(getStoredParentOrders(account.userId)).toEqual([]);

    // Logging in by phone number or email restores the same account and checks password
    const byPhone = authenticateOfflineParent({
      identifier: '0971112233',
      password: 'password123',
    });
    expect(byPhone.userId).toBe(account.userId);
    expect(byPhone.fullName).toBe('Chanda Phiri');

    expect(() =>
      authenticateOfflineParent({ identifier: 'chanda@example.com', password: 'wrong-password' }),
    ).toThrow(/Incorrect/);
  });

  it('persists profile edits, child CRUD, orders, and exposes them to Staff Administration', () => {
    const alice = registerOfflineParent({
      email: 'alice@example.com',
      password: 'password123',
      fullName: 'Alice Lungu',
      whatsapp: '0972000111',
    });
    const bob = registerOfflineParent({
      email: 'bob@example.com',
      password: 'password123',
      fullName: 'Bob Tembo',
      whatsapp: '0966000222',
    });

    saveStoredParentProfile(alice.userId, { full_name: 'Alice M. Lungu', whatsapp: '+260972000111' });
    const child = saveStoredChild(alice.userId, {
      name: 'Kabwe Lungu',
      level: 'Lower Primary / Grade 2',
      gender: 'Boy',
    });

    // Bob's account remains completely isolated with 0 children
    expect(getStoredParentAccount(bob.userId).children).toEqual([]);

    const firstItem = sampleShopItems[0]!;
    const firstSize = firstItem.sizes[0]!;
    const placed = placeStoredOrder(
      alice.userId,
      child.id,
      [{ id: firstItem.id, size: firstSize.label, quantity: 2 }],
      sampleShopItems,
    );

    expect(getStoredParentOrders(alice.userId)).toHaveLength(1);
    expect(getStoredParentOrders(bob.userId)).toHaveLength(0);

    // Staff dashboard reads all parent accounts and children from localStorage
    const allStored = listAllStoredParentData();
    expect(allStored.parents).toHaveLength(2);
    expect(allStored.children.map((c) => c.name)).toEqual(['Kabwe Lungu']);
    expect(allStored.orders.map((o) => o.id)).toContain(placed.id);

    // Staff Orders & Reports merge localStorage orders alongside sample data
    const mergedStaff = mergeStaffOrdersWithLocalStorage(getOfflineStaffOrders());
    expect(mergedStaff.orders.some((o) => o.id === placed.id && o.parent_name === 'Alice M. Lungu')).toBe(true);

    updateStoredStaffOrder(placed.id, 'Payment received', 'Verified Airtel receipt');
    const updatedParentOrders = getStoredParentOrders(alice.userId);
    expect(updatedParentOrders[0]?.status).toBe('Payment received');

    const mergedReports = mergeReportsWithLocalStorage(getOfflineReports());
    expect(mergedReports.orders.some((o) => o.id === placed.id && o.status === 'Payment received')).toBe(true);

    // Child edit & delete & cancel work cleanly
    saveStoredChild(alice.userId, {
      id: child.id,
      name: 'Kabwe Lungu',
      level: 'Lower Primary / Grade 3',
      gender: 'Boy',
    });
    expect(getStoredParentAccount(alice.userId).children[0]?.level).toBe('Lower Primary / Grade 3');

    deleteStoredChild(alice.userId, child.id);
    expect(getStoredParentAccount(alice.userId).children).toEqual([]);

    const secondChild = saveStoredChild(bob.userId, {
      name: 'Lombe Tembo',
      level: 'Pre-Grade',
      gender: 'Girl',
    });
    const bobOrder = placeStoredOrder(
      bob.userId,
      secondChild.id,
      [{ id: firstItem.id, size: firstSize.label, quantity: 1 }],
      sampleShopItems,
    );
    cancelStoredOrder(bob.userId, bobOrder.id);
    expect(getStoredParentOrders(bob.userId)[0]?.status).toBe('Cancelled');
  });
});
