import { handle, ok, parse, ApiError } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { taxonomySchema } from '@/lib/validation';

export const runtime = 'nodejs';

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    const body = parse(taxonomySchema.partial(), await req.json());
    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.kind !== undefined) data.kind = body.kind;
    if (body.sortOrder !== undefined) data.sortOrder = body.sortOrder;
    if (body.parentId !== undefined) data.parentId = body.parentId || null;

    try {
      const item = await prisma.taxonomy.update({
        where: { id: params.id },
        data: data as any,
      });
      return ok(item);
    } catch (e: any) {
      if (e?.code === 'P2002') throw new ApiError(409, 'CONFLICT', '同类型下名称已存在');
      if (e?.code === 'P2025') throw new ApiError(404, 'NOT_FOUND', '分类不存在');
      throw e;
    }
  });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    await prisma.taxonomy.delete({ where: { id: params.id } });
    return ok({ success: true });
  });
}
