import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/api/public/uniform-photos')({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { activeUniformPhotos } = await import('@/lib/shop/photo-service.server');
          return Response.json(await activeUniformPhotos(), { headers: { 'Cache-Control': 'no-store' } });
        } catch {
          return Response.json({ error: 'Uniform photo service unavailable' }, { status: 503 });
        }
      },
    },
  },
});