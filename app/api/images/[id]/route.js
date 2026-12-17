import { getImage } from '../../../../lib/projectStore';

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function GET(_request, { params }) {
  const { id } = await params;
  const image = UUID.test(id) ? await getImage(id) : null;
  if (!image) return new Response('Not found', { status: 404 });

  // Every upload gets a new address, so a stored image never changes and can be cached for good.
  return new Response(image.bytes, {
    headers: {
      'Content-Type': image.mime,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'",
    },
  });
}
