import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import {
  loadParentAccount,
  upsertParentProfile,
  upsertParentChild,
  removeParentChild,
  loadParentOrders,
  createParentOrder,
  cancelParentOrderById,
} from '@/lib/shop/orders.functions';
import { authenticateVisitorRequest } from '@/integrations/supabase/auth-middleware';
import { applyPrivateNoStoreHeaders } from '@/lib/cache-headers';

const createdClientConfigs = vi.hoisted(
  () => [] as Array<{ url: string; key: string; options: unknown }>,
);

const tokenUsers = new Map<string, { id: string; email: string }>([
  ['token-parent-a', { id: '11111111-1111-4111-8111-111111111111', email: 'parent.a@invalid.test' }],
  ['token-parent-b', { id: '22222222-2222-4222-8222-222222222222', email: 'parent.b@invalid.test' }],
]);

vi.mock('@supabase/supabase-js', () => ({
  createClient: (url: string, key: string, options: unknown) => {
    createdClientConfigs.push({ url, key, options });
    return {
      auth: {
        getUser: async (jwt?: string) => {
          const user = jwt ? tokenUsers.get(jwt) : undefined;
          if (!user) {
            return { data: { user: null }, error: { message: 'Invalid JWT' } };
          }
          return { data: { user }, error: null };
        },
      },
    };
  },
}));

afterEach(() => {
  createdClientConfigs.length = 0;
  vi.clearAllMocks();
});

interface Store {
  profiles: Array<{ user_id: string; full_name: string; whatsapp: string; updated_at: string }>;
  children: Array<{
    id: string;
    parent_id: string;
    name: string;
    level: string;
    gender: string;
    created_at: string;
  }>;
  orders: Array<{
    id: string;
    order_number: string;
    parent_id: string;
    parent_name: string;
    parent_whatsapp: string;
    child_id: string;
    child_name: string;
    child_level: string;
    child_gender: string;
    items: Array<{ id: string; name: string; size: string; quantity: number; price: number }>;
    total: number;
    status: string;
    created_at: string;
    updated_at: string;
  }>;
}

/**
 * Simulates Postgres RLS enforcement where every client instance carries only
 * the authenticated visitor's `uid` (auth.uid()).
 */
function createRlsScopedClient(uid: string, store: Store): SupabaseClient<Database> {
  function matchesFilters(row: Record<string, unknown>, filters: Array<[string, unknown]>) {
    return filters.every(([k, v]) => row[k] === v);
  }

  return {
    from(table: string) {
      const filters: Array<[string, unknown]> = [];

      const builder = {
        select() {
          return builder;
        },
        eq(col: string, val: unknown) {
          filters.push([col, val]);
          return builder;
        },
        order() {
          if (table === 'parent_children') {
            const data = store.children.filter(
              (c) => c.parent_id === uid && matchesFilters(c, filters),
            );
            return Promise.resolve({ data, error: null });
          }
          if (table === 'uniform_orders') {
            const data = store.orders.filter(
              (o) => o.parent_id === uid && matchesFilters(o, filters),
            );
            return Promise.resolve({ data, error: null });
          }
          return Promise.resolve({ data: [], error: null });
        },
        async maybeSingle() {
          if (table === 'parent_profiles') {
            const row = store.profiles.find(
              (p) => p.user_id === uid && matchesFilters(p, filters),
            );
            return { data: row ?? null, error: null };
          }
          return { data: null, error: null };
        },
        upsert(payload: Record<string, unknown>) {
          if (table === 'parent_profiles') {
            if (payload['user_id'] !== uid) {
              return Promise.resolve({
                data: null,
                error: { message: 'new row violates row-level security policy for table "parent_profiles"' },
              });
            }
            const next = {
              user_id: uid,
              full_name: String(payload['full_name'] ?? ''),
              whatsapp: String(payload['whatsapp'] ?? ''),
              updated_at: new Date().toISOString(),
            };
            const idx = store.profiles.findIndex((p) => p.user_id === uid);
            if (idx >= 0) store.profiles[idx] = next;
            else store.profiles.push(next);
            return Promise.resolve({ data: next, error: null });
          }
          return Promise.resolve({ data: null, error: null });
        },
        insert(payload: Record<string, unknown>) {
          if (table === 'parent_children') {
            if (payload['parent_id'] !== uid) {
              return {
                select: () => ({
                  single: async () => ({
                    data: null,
                    error: { message: 'new row violates row-level security policy' },
                  }),
                }),
              };
            }
            const id = crypto.randomUUID();
            const row = {
              id,
              parent_id: uid,
              name: String(payload['name'] ?? ''),
              level: String(payload['level'] ?? ''),
              gender: String(payload['gender'] ?? 'Boy'),
              created_at: new Date().toISOString(),
            };
            store.children.push(row);
            return {
              select: () => ({
                single: async () => ({ data: { id }, error: null }),
              }),
            };
          }
          return {
            select: () => ({
              single: async () => ({ data: null, error: { message: 'Unsupported' } }),
            }),
          };
        },
        update(payload: Record<string, unknown>) {
          const updateFilters: Array<[string, unknown]> = [...filters];
          const updater = {
            eq(col: string, val: unknown) {
              updateFilters.push([col, val]);
              return updater;
            },
            select() {
              return {
                async single() {
                  if (table === 'parent_children') {
                    const row = store.children.find(
                      (c) => c.parent_id === uid && matchesFilters(c, updateFilters),
                    );
                    if (!row) {
                      return { data: null, error: { message: 'Row not found or access denied' } };
                    }
                    Object.assign(row, payload);
                    return { data: { id: row.id }, error: null };
                  }
                  return { data: null, error: { message: 'Row not found' } };
                },
              };
            },
          };
          return updater;
        },
        delete() {
          const delFilters: Array<[string, unknown]> = [...filters];
          const deleter = {
            eq(col: string, val: unknown) {
              delFilters.push([col, val]);
              return deleter;
            },
            select() {
              return {
                async single() {
                  if (table === 'parent_children') {
                    const idx = store.children.findIndex(
                      (c) => c.parent_id === uid && matchesFilters(c, delFilters),
                    );
                    if (idx < 0) {
                      return { data: null, error: { message: 'Row not found or access denied' } };
                    }
                    const [removed] = store.children.splice(idx, 1);
                    return { data: { id: removed!.id }, error: null };
                  }
                  return { data: null, error: { message: 'Row not found' } };
                },
              };
            },
          };
          return deleter;
        },
      };
      return builder;
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      if (fn === 'place_uniform_order') {
        const child = store.children.find(
          (c) => c.id === args['_child_id'] && c.parent_id === uid,
        );
        const profile = store.profiles.find((p) => p.user_id === uid);
        if (!child || !profile) {
          return { data: null, error: { message: 'Child or parent profile not found for signed-in user' } };
        }
        const orderId = crypto.randomUUID();
        const orderNumber = `RA-000${store.orders.length + 1}`;
        const now = new Date().toISOString();
        store.orders.push({
          id: orderId,
          order_number: orderNumber,
          parent_id: uid,
          parent_name: profile.full_name,
          parent_whatsapp: profile.whatsapp,
          child_id: child.id,
          child_name: child.name,
          child_level: child.level,
          child_gender: child.gender,
          items: [{ id: 'item-1', name: 'School Uniform Shirt', size: '10', quantity: 1, price: 180 }],
          total: 180,
          status: 'Awaiting payment',
          created_at: now,
          updated_at: now,
        });
        return { data: [{ id: orderId, order_number: orderNumber }], error: null };
      }
      if (fn === 'cancel_uniform_order') {
        const order = store.orders.find(
          (o) => o.id === args['_order_id'] && o.parent_id === uid,
        );
        if (!order) {
          return { data: null, error: { message: 'Order not found for signed-in user' } };
        }
        order.status = 'Cancelled';
        return { data: true, error: null };
      }
      return { data: null, error: { message: 'Unknown RPC' } };
    },
  } as unknown as SupabaseClient<Database>;
}

describe('Per-request visitor isolation and Cache-Control', () => {
  it('creates an isolated, non-persisted Supabase client per visitor token and rejects unauthenticated callers', async () => {
    const env = { url: 'https://test.supabase.co', key: 'sb_publishable_test' };

    await expect(authenticateVisitorRequest('', env)).rejects.toThrow('Unauthorized');
    await expect(authenticateVisitorRequest('Bearer unknown-token', env)).rejects.toThrow('Unauthorized');

    const visitorA = await authenticateVisitorRequest('Bearer token-parent-a', env);
    const visitorB = await authenticateVisitorRequest('Bearer token-parent-b', env);

    expect(visitorA.userId).toBe('11111111-1111-4111-8111-111111111111');
    expect(visitorB.userId).toBe('22222222-2222-4222-8222-222222222222');
    expect(visitorA.supabase).not.toBe(visitorB.supabase);
    expect(createdClientConfigs).toHaveLength(3);
    for (const cfg of createdClientConfigs) {
      expect(cfg.options).toMatchObject({
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
    }
  });

  it('sends Cache-Control: private, no-store on all logged-in routes and server functions', () => {
    for (const path of [
      '/_serverFn/getParentAccount',
      '/dashboard',
      '/staff',
      '/staff/orders',
      '/staff/reports',
      '/uniforms/account',
      '/uniforms/checkout',
      '/uniforms/orders',
      '/uniforms/orders/abc',
    ]) {
      const res = applyPrivateNoStoreHeaders(
        new Request(`https://ranchdale.invalid${path}`),
        new Response('ok', { headers: { 'Cache-Control': 'public, max-age=3600' } }),
      );
      expect(res.headers.get('Cache-Control')).toBe('private, no-store');
      expect(res.headers.get('Pragma')).toBe('no-cache');
      expect(res.headers.get('Vary')).toContain('Authorization');
    }

    const publicHome = applyPrivateNoStoreHeaders(
      new Request('https://ranchdale.invalid/'),
      new Response('ok', { headers: { 'Cache-Control': 'public, max-age=60' } }),
    );
    expect(publicHome.headers.get('Cache-Control')).toBe('public, max-age=60');
  });
});

describe('Two parent users cannot view or mutate each other’s profile, children, or orders', () => {
  it('strictly isolates profiles, children, and uniform orders between Parent A and Parent B', async () => {
    const store: Store = { profiles: [], children: [], orders: [] };
    const parentAId = '11111111-1111-4111-8111-111111111111';
    const parentBId = '22222222-2222-4222-8222-222222222222';
    const clientA = createRlsScopedClient(parentAId, store);
    const clientB = createRlsScopedClient(parentBId, store);

    // Parent A saves profile, adds a child, and places an order
    await upsertParentProfile(clientA, parentAId, {
      full_name: 'Parent Alpha',
      whatsapp: '+260971111111',
    });
    const childA = await upsertParentChild(clientA, parentAId, {
      name: 'Child Alpha',
      level: 'Grade 3',
      gender: 'Boy',
    });
    const orderA = await createParentOrder(clientA, childA.id, [
      { id: '00000000-0000-4000-8000-000000000099', size: '10', quantity: 1 },
    ]);

    // Newly created Parent B starts completely empty and cannot see Parent A's data
    const accountBInitial = await loadParentAccount(clientB, parentBId);
    const ordersBInitial = await loadParentOrders(clientB, parentBId);
    expect(accountBInitial.profile).toBeNull();
    expect(accountBInitial.children).toEqual([]);
    expect(ordersBInitial).toEqual([]);

    // Parent B saves their own profile, child, and order
    await upsertParentProfile(clientB, parentBId, {
      full_name: 'Parent Beta',
      whatsapp: '+260972222222',
    });
    const childB = await upsertParentChild(clientB, parentBId, {
      name: 'Child Beta',
      level: 'Grade 5',
      gender: 'Girl',
    });
    const orderB = await createParentOrder(clientB, childB.id, [
      { id: '00000000-0000-4000-8000-000000000099', size: '12', quantity: 2 },
    ]);

    // Parent A sees only Parent A's profile, children, and orders
    const accountA = await loadParentAccount(clientA, parentAId);
    const ordersA = await loadParentOrders(clientA, parentAId);
    expect(accountA.profile?.full_name).toBe('Parent Alpha');
    expect(accountA.children.map((c) => c.name)).toEqual(['Child Alpha']);
    expect(ordersA.map((o) => o.id)).toEqual([orderA.id]);
    expect(ordersA[0]?.parent_name).toBe('Parent Alpha');

    // Parent B sees only Parent B's profile, children, and orders
    const accountB = await loadParentAccount(clientB, parentBId);
    const ordersB = await loadParentOrders(clientB, parentBId);
    expect(accountB.profile?.full_name).toBe('Parent Beta');
    expect(accountB.children.map((c) => c.name)).toEqual(['Child Beta']);
    expect(ordersB.map((o) => o.id)).toEqual([orderB.id]);
    expect(ordersB[0]?.parent_name).toBe('Parent Beta');

    // Cross-user access attempts (querying other parent's ID, editing/deleting other's child,
    // ordering for other's child, or cancelling other's order) all fail cleanly
    const crossAccountLookup = await loadParentAccount(clientB, parentAId);
    expect(crossAccountLookup.profile).toBeNull();
    expect(crossAccountLookup.children).toEqual([]);

    await expect(
      upsertParentChild(clientB, parentBId, {
        id: childA.id,
        name: 'Tampered Child',
        level: 'Grade 3',
        gender: 'Boy',
      }),
    ).rejects.toThrow();

    await expect(removeParentChild(clientB, parentBId, childA.id)).rejects.toThrow();
    await expect(
      createParentOrder(clientB, childA.id, [
        { id: '00000000-0000-4000-8000-000000000099', size: '10', quantity: 1 },
      ]),
    ).rejects.toThrow();
    await expect(cancelParentOrderById(clientB, orderA.id)).rejects.toThrow();

    // Parent A's data remains untouched
    const accountAAfter = await loadParentAccount(clientA, parentAId);
    const ordersAAfter = await loadParentOrders(clientA, parentAId);
    expect(accountAAfter.children[0]?.name).toBe('Child Alpha');
    expect(ordersAAfter[0]?.status).toBe('Awaiting payment');
  });
});
