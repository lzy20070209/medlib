import { handle, ok } from '@/lib/apiResponse';
import { ApiError } from '@/lib/apiResponse';
import { requireUser, isMember } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    const user = await requireUser();
    if (!isMember(user)) throw new ApiError(403, 'FORBIDDEN', '开通权限后才能收藏');

    const material = await prisma.material.findFirst({
      where: { id: params.id, isDeleted: false, isPublished: true },
      select: { id: true },
    });
    if (!material) throw new ApiError(404, 'NOT_FOUND', '资料不存在');

    const key = { userId_materialId: { userId: user.id, materialId: params.id } };
    const existing = await prisma.favorite.findUnique({ where: key });
    if (existing) {
      await prisma.favorite.delete({ where: key });
      return ok({ favorited: false });
    }
    await prisma.favorite.create({ data: { userId: user.id, materialId: params.id } });
    return ok({ favorited: true });
  });
}
