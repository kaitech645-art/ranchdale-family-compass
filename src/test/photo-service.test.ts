import { afterEach, describe, expect, it, vi } from 'vitest';
import { activeUniformPhotos, DEFAULT_PHOTO_SERVICE_URL, publicPhotoUrls } from '@/lib/shop/photo-service.server';

const mocks = vi.hoisted(() => ({ signed: vi.fn(), from: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { from: mocks.from, storage: { from: () => ({ createSignedUrls: mocks.signed }) } },
}));
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('external-host private photos', () => {
  it('needs no service key when there are no uploaded photos', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    expect(await publicPhotoUrls([], 'https://backend.example', 'https://backend.example')).toEqual([]);
  });
  it('keeps only paths belonging to the public catalogue', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('UNIFORM_PHOTO_SERVICE_URL', 'https://school.example/api/public/uniform-photos');
    const fetchMock = vi.fn().mockResolvedValue(Response.json({photos:[
      {path:'active/shirt.jpg',url:'https://storage.example/shirt.jpg'},
      {path:'hidden/shirt.jpg',url:'https://storage.example/hidden.jpg'},
    ]}));
    vi.stubGlobal('fetch', fetchMock);
    expect(await publicPhotoUrls(['active/shirt.jpg'], 'https://backend.example', 'https://backend.example'))
      .toEqual([{path:'active/shirt.jpg',url:'https://storage.example/shirt.jpg'}]);
    expect(fetchMock).toHaveBeenCalledWith('https://school.example/api/public/uniform-photos', expect.objectContaining({redirect:'manual'}));
  });
  it('falls back to the active photo service URL when UNIFORM_PHOTO_SERVICE_URL is unset', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
    vi.stubEnv('UNIFORM_PHOTO_SERVICE_URL', '');
    const fetchMock = vi.fn().mockResolvedValue(Response.json({
      photos: [{ path: 'blazer.jpeg', url: 'https://storage.example/blazer.jpeg' }],
    }));
    vi.stubGlobal('fetch', fetchMock);
    expect(await publicPhotoUrls(['blazer.jpeg'], 'https://backend.example', 'https://backend.example'))
      .toEqual([{ path: 'blazer.jpeg', url: 'https://storage.example/blazer.jpeg' }]);
    expect(fetchMock).toHaveBeenCalledWith(
      DEFAULT_PHOTO_SERVICE_URL,
      expect.objectContaining({ redirect: 'manual' }),
    );
  });
  it('the public service queries only active inventory before signing', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-only-key');
    vi.stubEnv('SUPABASE_URL', 'https://backend.example');
    vi.stubEnv('VITE_SUPABASE_URL', 'https://backend.example');
    const range = vi.fn().mockResolvedValue({data:[{id:'1',photos:['active/shirt.jpg']}],error:null});
    const eq = vi.fn().mockReturnValue({order: () => ({range})});
    mocks.from.mockReturnValue({select: () => ({eq})});
    mocks.signed.mockResolvedValue({data:[{path:'active/shirt.jpg',signedUrl:'https://backend.example/signed.jpg'}],error:null});
    expect((await activeUniformPhotos()).photos).toEqual([{path:'active/shirt.jpg',url:'https://backend.example/signed.jpg'}]);
    expect(eq).toHaveBeenCalledWith('active', true);
    expect(mocks.signed).toHaveBeenCalledWith(['active/shirt.jpg'], 3600);
  });
});