import { afterEach, describe, expect, it, vi } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import {
  classesQuery,
  meQuery,
  studentsQuery,
  termsQuery,
} from '@/lib/admin/queries';
import {
  getOfflineReports,
  getOfflineShopData,
  getOfflineStaffOrders,
  offlineDemoMe,
  sampleStudents,
} from '@/lib/admin/offline-data';
import { activeUniformPhotos, publicPhotoUrls } from '@/lib/shop/photo-service.server';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe('Offline fallback behavior across staff portal and shop', () => {
  it('loads sample students, classes, terms, and admin identity without Supabase env vars', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('SUPABASE_PUBLISHABLE_KEY', '');

    const client = new QueryClient();
    const [me, students, classes, terms] = await Promise.all([
      client.fetchQuery(meQuery),
      client.fetchQuery(studentsQuery),
      client.fetchQuery(classesQuery),
      client.fetchQuery(termsQuery),
    ]);

    expect(me).toEqual(offlineDemoMe);
    expect(students.length).toBe(sampleStudents.length);
    expect(classes.length).toBeGreaterThan(0);
    expect(terms.length).toBeGreaterThan(0);
  });

  it('provides offline staff orders, inventory, and reports without throwing', () => {
    const shop = getOfflineShopData();
    const staffOrders = getOfflineStaffOrders();
    const reports = getOfflineReports();

    expect(shop.items.length).toBeGreaterThan(0);
    expect(staffOrders.orders.length).toBeGreaterThan(0);
    expect(reports.orders.length).toBeGreaterThan(0);
    expect(reports.month).toMatch(/^\d{4}-\d{2}$/);
  });

  it('returns empty photo arrays cleanly when backend photo secrets are omitted', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('UNIFORM_PHOTO_SERVICE_URL', '');
    vi.stubEnv('SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_URL', '');

    await expect(
      publicPhotoUrls(['active/shirt.jpg'], 'https://example.invalid', 'https://example.invalid'),
    ).resolves.toEqual([]);
    await expect(activeUniformPhotos()).resolves.toEqual({ photos: [] });
  });
});
