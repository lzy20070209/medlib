import { handle, ok } from '@/lib/apiResponse';
import { requireUser } from '@/lib/auth';
import { isMember } from '@/lib/auth';

export const runtime = 'nodejs';

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    return ok({
      ...user,
      canReadAll: isMember(user),
    });
  });
}
