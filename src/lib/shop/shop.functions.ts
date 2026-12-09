import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import {
  deleteOfflineShopItem,
  getOfflineShopData,
  saveOfflineShopItem,
  saveOfflineShopSettings,
} from '@/lib/admin/offline-data';
import { itemSchema, settingsSchema, defaultSettings, type Item } from './model';
import { fallbackShopSettings } from './sample-shop';
import { z } from 'zod';

export async function loadShopData() {
  const envProcess = typeof process !== 'undefined' ? process.env : undefined;
  const key = (
    envProcess?.['SUPABASE_PUBLISHABLE_KEY'] ||
    import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] ||
    ''
  ).trim();
  const url = (
    envProcess?.['SUPABASE_URL'] ||
    import.meta.env['VITE_SUPABASE_URL'] ||
    ''
  ).trim();

  if (!key || !url || !/^https?:\/\//i.test(url)) {
    return getOfflineShopData();
  }

  try {
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith('sb_') && h.get('Authorization') === `Bearer ${key}`) {
            h.delete('Authorization');
          }
          h.set('apikey', key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });

    const [products, settings] = await Promise.all([
      client.from('uniforms').select('*').eq('active', true).order('created_at'),
      client.from('uniform_shop_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (products.error || !products.data || products.data.length === 0) {
      if (products.error) {
        console.warn('[Uniform Shop] Supabase query failed, falling back to sample collection:', products.error.message);
      }
      return getOfflineShopData();
    }

    const parsedSettings =
      !settings.error && settings.data ? settingsSchema.safeParse(settings.data) : null;
    const resolvedSettings = parsedSettings?.success ? parsedSettings.data : fallbackShopSettings;

    const paths = products.data.flatMap((p) => z.array(z.string()).catch([]).parse(p.photos));
    const base = import.meta.env['VITE_SUPABASE_URL'] || url;
    let signed: Array<{ path: string; url: string }> = [];
    if (paths.length > 0) {
      try {
        const { publicPhotoUrls } = await import('./photo-service.server');
        signed = await publicPhotoUrls(paths, url, base);
      } catch (photoError) {
        console.warn('[Uniform Shop] Unable to sign uniform photos, using item fallbacks:', photoError);
      }
    }

    const items = products.data.flatMap((p) => {
      const parsed = itemSchema.safeParse(p);
      if (!parsed.success) return [];
      const photoPaths = z.array(z.string()).catch([]).parse(p.photos);
      const photoUrls = photoPaths
        .map((path) => signed.find((s) => s.path === path)?.url ?? '')
        .filter(Boolean);
      return [{ ...parsed.data, id: p.id, photoUrls } satisfies Item];
    });

    if (items.length === 0) {
      return getOfflineShopData();
    }

    return { items, settings: resolvedSettings };
  } catch (error) {
    console.warn('[Uniform Shop] Unexpected error loading Supabase shop data, falling back to sample collection:', error);
    return getOfflineShopData();
  }
}

export const getShop = createServerFn({ method: 'GET' }).handler(async () => loadShopData());

export const getStaffShop = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (context.isOffline) {
      return getOfflineShopData();
    }

    try {
      const { data: allowed, error: roleError } = await context.supabase.rpc('has_any_role', {
        _user_id: context.userId,
        _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
      });
      if (roleError || !allowed) {
        return getOfflineShopData();
      }

      const [products, settings] = await Promise.all([
        context.supabase.from('uniforms').select('*').order('created_at'),
        context.supabase.from('uniform_shop_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (products.error || settings.error || !products.data?.length) {
        return getOfflineShopData();
      }

      const paths = products.data.flatMap((p) => z.array(z.string()).catch([]).parse(p.photos));
      const signed = paths.length
        ? await context.supabase.storage.from('uniform-photos').createSignedUrls(paths, 3600)
        : null;

      return {
        items: products.data.map((p) => ({
          ...itemSchema.parse(p),
          id: p.id,
          photoUrls: z
            .array(z.string())
            .catch([])
            .parse(p.photos)
            .map((path) => signed?.data?.find((s) => s.path === path)?.signedUrl ?? '')
            .filter(Boolean),
        })) as Item[],
        settings: settings.data ? settingsSchema.parse(settings.data) : defaultSettings,
      };
    } catch {
      return getOfflineShopData();
    }
  });

export const saveItem = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => itemSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return saveOfflineShopItem(data);
    }
    try {
      const { id, ...values } = data;
      const res = id
        ? await context.supabase.from('uniforms').update(values).eq('id', id).select('id').single()
        : await context.supabase.from('uniforms').insert(values).select('id').single();
      if (res.error || !res.data) {
        return saveOfflineShopItem(data);
      }
      return res.data;
    } catch {
      return saveOfflineShopItem(data);
    }
  });

export const deleteItem = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return deleteOfflineShopItem(data.id);
    }
    try {
      const res = await context.supabase.from('uniforms').delete().eq('id', data.id).select('id').single();
      if (res.error) {
        return deleteOfflineShopItem(data.id);
      }
      return true;
    } catch {
      return deleteOfflineShopItem(data.id);
    }
  });

export const saveSettings = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => settingsSchema.parse(input))
  .handler(async ({ data, context }) => {
    if (context.isOffline) {
      return saveOfflineShopSettings(data);
    }
    try {
      const res = await context.supabase.from('uniform_shop_settings').upsert({ ...data, id: 1 }).select('id').single();
      if (res.error) {
        return saveOfflineShopSettings(data);
      }
      return true;
    } catch {
      return saveOfflineShopSettings(data);
    }
  });