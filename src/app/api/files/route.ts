import { NextRequest } from 'next/server';
import { getObjectBuffer, verifyLocalFile } from '@/lib/storage';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const key = params.get('key') || '';
  const exp = Number(params.get('exp') || 0);
  const sig = params.get('sig') || '';

  if (!verifyLocalFile(key, exp, sig)) {
    return new Response('Forbidden', { status: 403 });
  }

  try {
    const buf = await getObjectBuffer(key);
    return new Response(new Uint8Array(buf), {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Cache-Control': 'private, no-store',
        'Content-Length': String(buf.length),
      },
    });
  } catch {
    return new Response('Not Found', { status: 404 });
  }
}
