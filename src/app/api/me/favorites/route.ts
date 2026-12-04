import { handle, ok } from '@/lib/apiResponse';
import { ApiError } from '@/lib/apiResponse';
import { requireUser, isMember } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    if (!isMember(user)) throw new ApiError(403, 'FORBIDDEN', '开通权限后可见');

    const rows = await prisma.favorite.findMany({
      where: { userId: user.id, material: { isDeleted: false } },
      orderBy: { createdAt: 'desc' },
      include: { material: true },
    });

    return ok({
      items: rows.map((f) => ({
        id: f.material.id,
        title: f.material.title,
        coverUrl: f.material.coverUrl,
        fileType: f.material.fileType,
        isMemberOnly: f.material.isMemberOnly,
        createdAt: f.createdAt,
      })),
    });
  });
}
