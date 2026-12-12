import { z } from 'zod';

const photoResponse = z.object({ photos: z.array(z.object({ path: z.string(), url: z.string().url() })) });

export const DEFAULT_PHOTO_SERVICE_URL = 'https://ranchdale-family-compass.lovable.app/api/public/uniform-photos';

function toHttpsServiceUrl(candidate: string): string | null {
  const trimmed = candidate.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    return parsed.href;
  } catch {
    return null;
  }
}

/** Only call inside a server handler, after selecting active public inventory. */
export async function publicPhotoUrls(
  paths: string[],
  serverUrl: string,
  publicUrl: string,
  extraServiceUrls: string[] = [],
) {
  if (!paths.length) return [];

  try {
    const serviceKey = (process.env['SUPABASE_SERVICE_ROLE_KEY'] || '').trim();
    if (serviceKey) {
      const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
      const result = await supabaseAdmin.storage.from('uniform-photos').createSignedUrls(paths, 3600);
      if (result.error) return [];
      return (result.data ?? []).flatMap((photo) =>
        photo.signedUrl ? [{ path: photo.path ?? '', url: photo.signedUrl.replace(serverUrl, publicUrl) }] : [],
      );
    }

    const explicit = toHttpsServiceUrl(process.env['UNIFORM_PHOTO_SERVICE_URL'] || '');
    const candidates = explicit
      ? [explicit]
      : [...new Set([...extraServiceUrls, DEFAULT_PHOTO_SERVICE_URL].map(toHttpsServiceUrl).filter((u): u is string => Boolean(u)))];

    const allowed = new Set(paths);
    for (const address of candidates) {
      try {
        const response = await fetch(address, { signal: AbortSignal.timeout(6000), redirect: 'manual' });
        if (!response.ok) continue;
        const { photos } = photoResponse.parse(await response.json());
        const matched = photos.filter((photo) => allowed.has(photo.path));
        if (matched.length > 0 || address === explicit) {
          return matched;
        }
      } catch {
        // Try next candidate photo service URL.
      }
    }

    return [];
  } catch {
    return [];
  }
}

/** Public service: never accept a requested path, item ID or storage bucket. */
export async function activeUniformPhotos() {
  try {
    const key = (process.env['SUPABASE_SERVICE_ROLE_KEY'] || '').trim();
    const serverUrl = (process.env['SUPABASE_URL'] || '').trim();
    const publicUrl = (import.meta.env['VITE_SUPABASE_URL'] || serverUrl).trim();
    if (!key || !serverUrl || !publicUrl) {
      return { photos: [] as Array<{ path: string; url: string }> };
    }

    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const paths: string[] = [];
    for (let offset = 0; ; offset += 500) {
      const result = await supabaseAdmin
        .from('uniforms')
        .select('id,photos')
        .eq('active', true)
        .order('id')
        .range(offset, offset + 499);
      if (result.error) return { photos: [] as Array<{ path: string; url: string }> };
      for (const item of result.data ?? []) paths.push(...z.array(z.string()).catch([]).parse(item.photos));
      if ((result.data?.length ?? 0) < 500) break;
    }
    return { photos: await publicPhotoUrls([...new Set(paths)], serverUrl, publicUrl) };
  } catch {
    return { photos: [] as Array<{ path: string; url: string }> };
  }
}