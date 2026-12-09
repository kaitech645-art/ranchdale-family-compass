import { describe, it, expect, vi, afterEach } from 'vitest';
import { enquiryLines, enquiryMessage, defaultSettings, type Item } from '@/lib/shop/model';
import { fallbackShopData } from '@/lib/shop/sample-shop';
import { loadShopData } from '@/lib/shop/shop.functions';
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

import { orderWhatsappMessage, canParentCancel } from '@/lib/shop/model';

describe('Uniform orders', () => {
  const order = {
    order_number: 'RA-0001',
    parent_name: 'Mary Banda',
    child_name: 'John',
    total: 240,
    items: [{ id: 'x', name: 'Boys Shirt', size: '10', quantity: 2, price: 120 }],
  };
  it('pre-fills the order number, parent name and total on WhatsApp', () => {
    for (const kind of ['order', 'proof'] as const) {
      const m = orderWhatsappMessage(order, kind);
      expect(m).toContain('RA-0001');
      expect(m).toContain('Parent: Mary Banda');
      expect(m).toContain('Total: K240');
    }
  });
  it('lets parents cancel only while awaiting payment', () => {
    expect(canParentCancel('Awaiting payment')).toBe(true);
    expect(canParentCancel('Payment received')).toBe(false);
    expect(canParentCancel('Cancelled')).toBe(false);
  });
});

describe('Uniform shop fallback loading', () => {
  it('falls back to sample collection when Supabase env vars are missing', async () => {
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', '');
    const data = await loadShopData();
    expect(data.items.length).toBe(fallbackShopData.items.length);
    expect(data.items[0]?.name).toBe('School Uniform Shirt');
  });

  it('falls back to sample collection when Supabase returns an error', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'anon-key');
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
    const data = await loadShopData();
    expect(data.items).toEqual(fallbackShopData.items);
  });

  it('falls back to sample collection when Supabase returns 0 products', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'anon-key');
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
    expect(data.items).toEqual(fallbackShopData.items);
  });

  it('falls back to sample collection when Supabase request throws', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', 'anon-key');
    supabaseMocks.from.mockImplementation(() => {
      throw new Error('Network error');
    });
    const data = await loadShopData();
    expect(data.items).toEqual(fallbackShopData.items);
  });
});

