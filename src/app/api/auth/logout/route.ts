import { handle, ok } from '@/lib/apiResponse';
import { destroySession } from '@/lib/session';

export const runtime = 'nodejs';

export async function POST() {
  return handle(async () => {
    await destroySession();
    return ok({ success: true });
  });
}
