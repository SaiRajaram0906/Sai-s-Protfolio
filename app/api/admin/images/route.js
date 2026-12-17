import { NextResponse } from 'next/server';
import { adminRoute, jsonError } from '../../../../lib/adminAuth';
import { saveImage } from '../../../../lib/projectStore';

const MAX_BYTES = 3 * 1024 * 1024;

// The file's own signature decides its type, not the name or type the browser sends.
function detectMime(bytes) {
  const hex = bytes.subarray(0, 8).toString('hex');
  if (hex === '89504e470d0a1a0a') return 'image/png';
  if (hex.startsWith('ffd8ff')) return 'image/jpeg';
  if (bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

export const POST = adminRoute(async (request) => {
  if (Number(request.headers.get('content-length')) > MAX_BYTES) {
    return jsonError(413, 'Use an image smaller than 3 MB.');
  }
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > MAX_BYTES) return jsonError(413, 'Use an image smaller than 3 MB.');

  const mime = detectMime(bytes);
  if (!mime) return jsonError(415, 'Use a PNG, JPEG or WebP image.');

  return NextResponse.json({ imageUrl: await saveImage(mime, bytes) }, { status: 201 });
});
