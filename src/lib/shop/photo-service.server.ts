import { z } from 'zod';

const photoResponse = z.object({ photos: z.array(z.object({ path: z.string(), url: z.string().url() })) });

/** Only call inside a server handler, after selecting active public inventory. */
export async function publicPhotoUrls(paths: string[], serverUrl: string, publicUrl: string) {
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

    const address = (process.env['UNIFORM_PHOTO_SERVICE_URL'] || '').trim();
    if (!address || new URL(address).protocol !== 'https:') {
      return [];
    }

    const response = await fetch(address, { signal: AbortSignal.timeout(15000), redirect: 'manual' });
    if (!response.ok) return [];
    const { photos } = photoResponse.parse(await response.json());
    const allowed = new Set(paths);
    return photos.filter((photo) => allowed.has(photo.path));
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