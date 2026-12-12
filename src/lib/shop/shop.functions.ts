import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import {
  createPerRequestSupabaseClient,
  hasSupabaseConfig,
  readSupabaseEnv,
} from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { itemSchema, settingsSchema, defaultSettings, type Item } from './model';

function isDirectPhotoUrl(value: string): boolean {
  return /^https:\/\//i.test(value) || /^data:image\//i.test(value);
}

function websitePhotoServiceUrl(websiteUrl: string): string[] {
  try {
    const parsed = new URL(websiteUrl);
    if (parsed.protocol !== 'https:') return [];
    return [`${parsed.origin}/api/public/uniform-photos`];
  } catch {
    return [];
  }
}

export async function loadShopData() {
  if (!hasSupabaseConfig()) {
    console.error('[Uniform Shop] Missing or invalid Supabase configuration.');
    throw new Error('Unable to load the uniform shop right now.');
  }

  const { url } = readSupabaseEnv();

  try {
    const client = createPerRequestSupabaseClient();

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

    const allPaths = products.data.flatMap((p) => z.array(z.string()).catch([]).parse(p.photos));
    const storagePaths = [...new Set(allPaths.filter((path) => path && !isDirectPhotoUrl(path)))];
    const base = import.meta.env['VITE_SUPABASE_URL'] || url;
    let signed: Array<{ path: string; url: string }> = [];
    if (storagePaths.length > 0) {
      try {
        const { publicPhotoUrls } = await import('./photo-service.server');
        signed = await publicPhotoUrls(
          storagePaths,
          url,
          base,
          websitePhotoServiceUrl(resolvedSettings.website_url),
        );
      } catch (photoError) {
        console.error(
          '[Uniform Shop] Unable to sign uniform photos:',
          photoError instanceof Error ? photoError.message : String(photoError),
        );
      }

      const signedSet = new Set(signed.map((s) => s.path));
      const missingPaths = storagePaths.filter((p) => !signedSet.has(p));
      if (missingPaths.length > 0 && client.storage) {
        try {
          const fallbackSigned = await client.storage
            .from('uniform-photos')
            .createSignedUrls(missingPaths, 3600);
          if (!fallbackSigned.error && fallbackSigned.data) {
            for (const entry of fallbackSigned.data) {
              if (entry.signedUrl && entry.path) {
                signed.push({ path: entry.path, url: entry.signedUrl });
              }
            }
          }
        } catch {
          // Storage bucket remains private to anon when no photo policy/service is available.
        }
      }
    }

    const parsedRows = products.data.flatMap((p) => {
      const parsed = itemSchema.safeParse(p);
      if (!parsed.success) return [];
      const photoPaths = z.array(z.string()).catch([]).parse(p.photos);
      const photoUrls = photoPaths
        .map((path) => (isDirectPhotoUrl(path) ? path : (signed.find((s) => s.path === path)?.url ?? '')))
        .filter(Boolean);
      const createdAt = typeof p.created_at === 'string' ? p.created_at : '';
      return [{ item: { ...parsed.data, id: p.id, photoUrls } satisfies Item, createdAt }];
    });

    // Show school-uploaded (non-sample) uniforms first (newest first), followed by any remaining sample items.
    parsedRows.sort((a, b) => {
      if (a.item.is_sample !== b.item.is_sample) {
        return a.item.is_sample ? 1 : -1;
      }
      if (!a.item.is_sample && a.createdAt !== b.createdAt) {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return 0;
    });

    return { items: parsedRows.map((entry) => entry.item), settings: resolvedSettings };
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
    const paths = [
      ...new Set(
        rows
          .flatMap((p) => z.array(z.string()).catch([]).parse(p.photos))
          .filter((path) => path && !isDirectPhotoUrl(path)),
      ),
    ];
    const signed = paths.length
      ? await context.supabase.storage.from('uniform-photos').createSignedUrls(paths, 3600)
      : null;

    const items = rows.map((p) => ({
      ...itemSchema.parse(p),
      id: p.id,
      photoUrls: z
        .array(z.string())
        .catch([])
        .parse(p.photos)
        .map((path) =>
          isDirectPhotoUrl(path) ? path : (signed?.data?.find((s) => s.path === path)?.signedUrl ?? ''),
        )
        .filter(Boolean),
    })) as Item[];

    items.sort((a, b) => (a.is_sample === b.is_sample ? 0 : a.is_sample ? 1 : -1));

    return {
      items,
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

export async function deleteUniformItems(
  supabase: SupabaseClient<Database>,
  userId: string,
  ids: string[],
): Promise<{ deletedCount: number }> {
  const uniqueIds = [...new Set(ids)];
  if (!uniqueIds.length) {
    throw new Error('Select at least one uniform to delete.');
  }

  const { data: allowed, error: roleError } = await supabase.rpc('has_any_role', {
    _user_id: userId,
    _roles: ['super_admin', 'headteacher', 'bursar', 'teacher'],
  });
  if (roleError || !allowed) {
    throw new Error('Forbidden');
  }

  const targetRes = await supabase.from('uniforms').select('id, photos').in('id', uniqueIds);
  if (targetRes.error) {
    console.error('[Staff Shop] Failed to inspect uniforms before deletion:', targetRes.error.message);
    throw new Error('Unable to delete uniform');
  }

  const candidatePaths = [
    ...new Set(
      (targetRes.data ?? [])
        .flatMap((row) => z.array(z.string()).catch([]).parse(row.photos))
        .filter((path) => path && !isDirectPhotoUrl(path)),
    ),
  ];

  const deleteRes = await supabase.from('uniforms').delete().in('id', uniqueIds).select('id');
  if (deleteRes.error) {
    console.error('[Staff Shop] Failed to delete uniform(s):', deleteRes.error.message);
    throw new Error('Unable to delete uniform');
  }

  if (candidatePaths.length > 0 && supabase.storage) {
    try {
      const remainingRes = await supabase.from('uniforms').select('photos');
      const stillUsed = new Set(
        (remainingRes.data ?? []).flatMap((row) => z.array(z.string()).catch([]).parse(row.photos)),
      );
      const unusedPaths = candidatePaths.filter((path) => !stillUsed.has(path));
      if (unusedPaths.length > 0) {
        await supabase.storage.from('uniform-photos').remove(unusedPaths);
      }
    } catch {
      // Non-fatal: the uniform record itself has already been deleted.
    }
  }

  return { deletedCount: deleteRes.data?.length ?? 0 };
}

export const deleteItem = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await deleteUniformItems(context.supabase, context.userId, [data.id]);
    return true;
  });

export const deleteItems = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ ids: z.array(z.string().uuid()).min(1).max(200) }).parse(input))
  .handler(async ({ data, context }) => deleteUniformItems(context.supabase, context.userId, data.ids));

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