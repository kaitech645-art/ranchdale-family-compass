import { z } from 'zod';

const photoResponse = z.object({ photos: z.array(z.object({ path: z.string(), url: z.string().url() })) });

/** Only call inside a server handler, after selecting active public inventory. */
export async function publicPhotoUrls(paths: string[], serverUrl: string, publicUrl: string) {
  if (!paths.length) return [];
  const serviceKey = process.env['SUPABASE_SERVICE_ROLE_KEY'];
  if (serviceKey) {
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const result = await supabaseAdmin.storage.from('uniform-photos').createSignedUrls(paths, 3600);
    if (result.error) throw new Error('Unable to load uniform photos');
    return (result.data ?? []).flatMap(photo => photo.signedUrl
      ? [{ path: photo.path ?? '', url: photo.signedUrl.replace(serverUrl, publicUrl) }] : []);
  }
  // Vercel never receives Lovable Cloud's managed private key. This service
  // accepts no paths from the caller and signs only currently active uniforms.
  const address = process.env['UNIFORM_PHOTO_SERVICE_URL'];
  if (!address || new URL(address).protocol !== 'https:') {
    throw new Error('Configure the secure uniform photo service for this host');
  }
  const response = await fetch(address, { signal: AbortSignal.timeout(15000), redirect: 'manual' });
  if (!response.ok) throw new Error('Unable to load uniform photos');
  const { photos } = photoResponse.parse(await response.json());
  const allowed = new Set(paths);
  return photos.filter(photo => allowed.has(photo.path));
}

/** Public service: never accept a requested path, item ID or storage bucket. */
export async function activeUniformPhotos() {
  const key = process.env['SUPABASE_SERVICE_ROLE_KEY'];
  const serverUrl = process.env['SUPABASE_URL'];
  const publicUrl = import.meta.env['VITE_SUPABASE_URL'];
  if (!key || !serverUrl || !publicUrl) throw new Error('Photo service is available on Lovable hosting only');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const paths: string[] = [];
  for (let offset = 0; ; offset += 500) {
    const result = await supabaseAdmin.from('uniforms').select('id,photos').eq('active', true).order('id').range(offset, offset + 499);
    if (result.error) throw new Error('Unable to load uniform photos');
    for (const item of result.data ?? []) paths.push(...z.array(z.string()).parse(item.photos));
    if ((result.data?.length ?? 0) < 500) break;
  }
  return { photos: await publicPhotoUrls([...new Set(paths)], serverUrl, publicUrl) };
}