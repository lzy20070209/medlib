import { handle, ok, parse } from '@/lib/apiResponse';
import { ApiError } from '@/lib/apiResponse';
import { requireUser, isMember } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { historySchema } from '@/lib/validation';

export const runtime = 'nodejs';

export async function PUT(req: Request, { params }: { params: { materialId: string } }) {
  return handle(async () => {
    const user = await requireUser();
    if (!isMember(user)) throw new ApiError(403, 'FORBIDDEN', '开通权限后记录进度');

    const body = parse(historySchema, await req.json());
    const material = await prisma.material.findFirst({
      where: { id: params.materialId, isDeleted: false },
      select: { id: true },
    });
    if (!material) throw new ApiError(404, 'NOT_FOUND', '资料不存在');

    await prisma.history.upsert({
      where: {
        userId_materialId: { userId: user.id, materialId: params.materialId },
      },
      create: {
        userId: user.id,
        materialId: params.materialId,
        lastPage: body.lastPage,
        progress: body.progress,
      },
      update: { lastPage: body.lastPage, progress: body.progress },
    });

    return ok({ success: true });
  });
}
