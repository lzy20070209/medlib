import { handle, ok } from '@/lib/apiResponse';
import { ApiError } from '@/lib/apiResponse';
import { requireUser } from '@/lib/auth';
import { isMember } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    const user = await requireUser();
    const m = await prisma.material.findFirst({
      where: { id: params.id, isDeleted: false, isPublished: true },
      include: { taxonomies: { include: { taxonomy: true } } },
    });
    if (!m) throw new ApiError(404, 'NOT_FOUND', '资料不存在或已下架');

    const favorite = await prisma.favorite.findUnique({
      where: { userId_materialId: { userId: user.id, materialId: m.id } },
    });

    return ok({
      id: m.id,
      title: m.title,
      description: m.description,
      author: m.author,
      fileType: m.fileType,
      coverUrl: m.coverUrl,
      pageCount: m.pageCount,
      trialPages: m.trialPages,
      isMemberOnly: m.isMemberOnly,
      views: m.views,
      sortOrder: m.sortOrder,
      createdAt: m.createdAt,
      updatedAt: m.updatedAt,
      canReadAll: isMember(user),
      favorited: !!favorite,
      taxonomies: m.taxonomies.map((mt) => ({
        id: mt.taxonomy.id,
        name: mt.taxonomy.name,
        kind: mt.taxonomy.kind,
      })),
    });
  });
}
