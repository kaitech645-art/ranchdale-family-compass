import { describe, it, expect, vi, afterEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import {
  enquiryLines,
  enquiryMessage,
  defaultSettings,
  orderWhatsappMessage,
  canParentCancel,
  type Item,
} from '@/lib/shop/model';
import { deleteUniformItems, loadShopData } from '@/lib/shop/shop.functions';
import { shopWhatsappLink } from '@/lib/whatsapp';

const supabaseMocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    from: supabaseMocks.from,
  }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

const item: Item = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Boys Shirt',
  category: 'shirt',
  gender: 'Boys',
  level: 'Lower Primary',
  description: '',
  colour: '',
  material: '',
  sizes: [
    { label: '10', price: 120, status: 'In stock' },
    { label: '12', price: 130, status: 'Out of stock' },
  ],
  photos: [],
  photoUrls: [],
  sample_photo: null,
  is_sample: false,
  active: true,
};

describe('Uniform enquiries', () => {
  it('includes size prices and total in the WhatsApp enquiry', () => {
    const message = enquiryMessage(enquiryLines([{ id: item.id, size: '10', quantity: 2 }], [item]));
    expect(message).toContain('2x Boys Shirt (size 10) K120 each — K240');
    expect(message).toContain('Total K240');
  });

  it('excludes out-of-stock sizes from ordering', () => {
    const lines = enquiryLines([{ id: item.id, size: '12', quantity: 1 }], [item]);
    expect(lines[0]?.available).toBe(false);
    expect(enquiryMessage(lines)).not.toContain('Boys Shirt');
  });

  it('excludes hidden uniforms from ordering', () => {
    expect(
      enquiryLines([{ id: item.id, size: '10', quantity: 1 }], [{ ...item, active: false }])[0]
        ?.available,
    ).toBe(false);
  });

  it('uses the school WhatsApp number by default', () => {
    expect(shopWhatsappLink(defaultSettings.whatsapp_number, 'Order')).toBe(
      'https://wa.me/260972235211?text=Order',
    );
  });
});

describe('Uniform orders', () => {
  const order = {
    order_number: 'RA-0001',
    parent_name: 'Test Parent',
    child_name: 'Child One',
    total: 240,
    items: [{ id: 'x', name: 'Boys Shirt', size: '10', quantity: 2, price: 120 }],
  };

  it('pre-fills the order number, parent name and total on WhatsApp', () => {
    for (const kind of ['order', 'proof'] as const) {
      const m = orderWhatsappMessage(order, kind);
      expect(m).toContain('RA-0001');
      expect(m).toContain('Parent: Test Parent');
      expect(m).toContain('Total: K240');
    }
  });

  it('lets parents cancel only while awaiting payment', () => {
    expect(canParentCancel('Awaiting payment')).toBe(true);
    expect(canParentCancel('Payment received')).toBe(false);
    expect(canParentCancel('Cancelled')).toBe(false);
  });
});

describe('Uniform shop loading without sample fallbacks', () => {
  it('logs an error and throws when Supabase env vars are missing', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', '');
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(loadShopData()).rejects.toThrow('Unable to load the uniform shop right now.');
    expect(errSpy).toHaveBeenCalledWith('[Uniform Shop] Missing or invalid Supabase configuration.');
  });

  it('logs an error and throws when Supabase returns an error', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://shop-test.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    supabaseMocks.from.mockImplementation((table: string) => {
      if (table === 'uniforms') {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: null, error: { message: 'relation does not exist' } }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      };
    });

    await expect(loadShopData()).rejects.toThrow('Unable to load the uniform shop right now.');
    expect(errSpy).toHaveBeenCalledWith(
      '[Uniform Shop] Failed to fetch uniforms:',
      'relation does not exist',
    );
  });

  it('returns an empty item list when Supabase returns 0 active products', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://shop-test.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');

    supabaseMocks.from.mockImplementation((table: string) => {
      if (table === 'uniforms') {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: [], error: null }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      };
    });

    const data = await loadShopData();
    expect(data.items).toEqual([]);
  });

  it('logs an error and throws when Supabase request throws', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://shop-test.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    supabaseMocks.from.mockImplementation(() => {
      throw new Error('Network error');
    });

    await expect(loadShopData()).rejects.toThrow('Unable to load the uniform shop right now.');
    expect(errSpy).toHaveBeenCalledWith(
      '[Uniform Shop] Unexpected error loading uniforms:',
      'Network error',
    );
  });

  it('orders newly uploaded real uniforms ahead of sample items and preserves direct photo URLs', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://shop-test.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test');

    supabaseMocks.from.mockImplementation((table: string) => {
      if (table === 'uniforms') {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({
                data: [
                  {
                    ...item,
                    id: '00000000-0000-4000-8000-000000000010',
                    name: 'SAMPLE — Shirt',
                    is_sample: true,
                    created_at: '2026-01-01T00:00:00Z',
                  },
                  {
                    ...item,
                    id: '00000000-0000-4000-8000-000000000011',
                    name: 'School Blazer',
                    photos: ['https://cdn.example.com/blazer.jpg'],
                    is_sample: false,
                    created_at: '2026-02-01T00:00:00Z',
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: null, error: null }),
          }),
        }),
      };
    });

    const data = await loadShopData();
    expect(data.items.map((i) => i.name)).toEqual(['School Blazer', 'SAMPLE — Shirt']);
    expect(data.items[0]?.photoUrls).toEqual(['https://cdn.example.com/blazer.jpg']);
  });
});

describe('Staff uniform removal', () => {
  it('deletes uniform rows and cleans up only unreferenced storage photos', async () => {
    const removedStoragePaths: string[][] = [];
    const targetId = '00000000-0000-4000-8000-000000000020';

    const mockSupabase = {
      rpc: vi.fn(async () => ({ data: true, error: null })),
      from: vi.fn((table: string) => {
        if (table !== 'uniforms') throw new Error(`Unexpected table ${table}`);
        return {
          select: (cols: string) => {
            if (cols === 'id, photos') {
              return {
                in: async () => ({
                  data: [{ id: targetId, photos: ['unused.jpeg', 'shared.jpeg'] }],
                  error: null,
                }),
              };
            }
            return Promise.resolve({
              data: [{ photos: ['shared.jpeg'] }],
              error: null,
            });
          },
          delete: () => ({
            in: () => ({
              select: async () => ({
                data: [{ id: targetId }],
                error: null,
              }),
            }),
          }),
        };
      }),
      storage: {
        from: () => ({
          remove: async (paths: string[]) => {
            removedStoragePaths.push(paths);
            return { error: null };
          },
        }),
      },
    } as unknown as SupabaseClient<Database>;

    const result = await deleteUniformItems(mockSupabase, 'staff-1', [targetId]);
    expect(result.deletedCount).toBe(1);
    expect(removedStoragePaths).toEqual([['unused.jpeg']]);
  });

  it('rejects uniform deletion for unauthorized users', async () => {
    const mockSupabase = {
      rpc: vi.fn(async () => ({ data: false, error: null })),
    } as unknown as SupabaseClient<Database>;

    await expect(
      deleteUniformItems(mockSupabase, 'parent-1', ['00000000-0000-4000-8000-000000000020']),
    ).rejects.toThrow('Forbidden');
  });
});
