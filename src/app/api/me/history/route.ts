import { handle, ok } from '@/lib/apiResponse';
import { ApiError } from '@/lib/apiResponse';
import { requireUser, isMember } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    if (!isMember(user)) throw new ApiError(403, 'FORBIDDEN', '开通权限后可见');

    const rows = await prisma.history.findMany({
      where: { userId: user.id, material: { isDeleted: false } },
      orderBy: { updatedAt: 'desc' },
      include: { material: true },
    });

    return ok({
      items: rows.map((h) => ({
        id: h.material.id,
        title: h.material.title,
        coverUrl: h.material.coverUrl,
        fileType: h.material.fileType,
        lastPage: h.lastPage,
        progress: h.progress,
        updatedAt: h.updatedAt,
      })),
    });
  });
}
