import { createServerFn } from '@tanstack/react-start';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import type { Database } from '@/integrations/supabase/types';
import { itemSchema, settingsSchema, defaultSettings, type Item } from './model';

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
    console.error('[Uniform Shop] Missing or invalid Supabase configuration.');
    throw new Error('Unable to load the uniform shop right now.');
  }

  try {
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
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

    if (products.error) {
      console.error('[Uniform Shop] Failed to fetch uniforms:', products.error.message);
      throw new Error('Unable to load the uniform shop right now.');
    }

    if (settings.error) {
      console.error('[Uniform Shop] Failed to fetch shop settings:', settings.error.message);
    }

    const parsedSettings =
      !settings.error && settings.data ? settingsSchema.safeParse(settings.data) : null;
    const resolvedSettings = parsedSettings?.success ? parsedSettings.data : defaultSettings;

    if (!products.data || products.data.length === 0) {
      return { items: [] as Item[], settings: resolvedSettings };
    }

    const paths = products.data.flatMap((p) => z.array(z.string()).catch([]).parse(p.photos));
    const base = import.meta.env['VITE_SUPABASE_URL'] || url;
    let signed: Array<{ path: string; url: string }> = [];
    if (paths.length > 0) {
      try {
        const { publicPhotoUrls } = await import('./photo-service.server');
        signed = await publicPhotoUrls(paths, url, base);
      } catch (photoError) {
        console.error(
          '[Uniform Shop] Unable to sign uniform photos:',
          photoError instanceof Error ? photoError.message : String(photoError),
        );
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

    return { items, settings: resolvedSettings };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message !== 'Unable to load the uniform shop right now.') {
      console.error('[Uniform Shop] Unexpected error loading uniforms:', message);
    }
    throw new Error('Unable to load the uniform shop right now.');
  }
}

export const getShop = createServerFn({ method: 'GET' }).handler(async () => loadShopData());

export const getStaffShop = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc('has_any_role', {
      _user_id: context.userId,
      _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
    });
    if (roleError || !allowed) {
      throw new Error('Forbidden');
    }

    const [products, settings] = await Promise.all([
      context.supabase.from('uniforms').select('*').order('created_at'),
      context.supabase.from('uniform_shop_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    if (products.error) {
      console.error('[Staff Shop] Failed to load uniforms:', products.error.message);
      throw new Error('Unable to load uniform inventory.');
    }
    if (settings.error) {
      console.error('[Staff Shop] Failed to load settings:', settings.error.message);
      throw new Error('Unable to load shop settings.');
    }

    const rows = products.data ?? [];
    const paths = rows.flatMap((p) => z.array(z.string()).catch([]).parse(p.photos));
    const signed = paths.length
      ? await context.supabase.storage.from('uniform-photos').createSignedUrls(paths, 3600)
      : null;

    return {
      items: rows.map((p) => ({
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
  });

export const saveItem = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => itemSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc('has_any_role', {
      _user_id: context.userId,
      _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
    });
    if (roleError || !allowed) {
      throw new Error('Forbidden');
    }

    const { id, ...values } = data;
    const res = id
      ? await context.supabase.from('uniforms').update(values).eq('id', id).select('id').single()
      : await context.supabase.from('uniforms').insert(values).select('id').single();
    if (res.error || !res.data) {
      console.error('[Staff Shop] Failed to save uniform:', res.error?.message ?? 'Unknown error');
      throw new Error('Unable to save uniform');
    }
    return res.data;
  });

export const deleteItem = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc('has_any_role', {
      _user_id: context.userId,
      _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
    });
    if (roleError || !allowed) {
      throw new Error('Forbidden');
    }

    const res = await context.supabase.from('uniforms').delete().eq('id', data.id).select('id').single();
    if (res.error) {
      console.error('[Staff Shop] Failed to delete uniform:', res.error.message);
      throw new Error('Unable to delete uniform');
    }
    return true;
  });

export const saveSettings = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => settingsSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed, error: roleError } = await context.supabase.rpc('has_any_role', {
      _user_id: context.userId,
      _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
    });
    if (roleError || !allowed) {
      throw new Error('Forbidden');
    }

    const res = await context.supabase.from('uniform_shop_settings').upsert({ ...data, id: 1 }).select('id').single();
    if (res.error) {
      console.error('[Staff Shop] Failed to save settings:', res.error.message);
      throw new Error('Unable to save shop settings');
    }
    return true;
  });