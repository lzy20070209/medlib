import { handle, ok, parse } from '@/lib/apiResponse';
import { ApiError } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { materialMetaSchema } from '@/lib/validation';
import { regenerateTrial } from '@/lib/materialService';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    const m = await prisma.material.findUnique({
      where: { id: params.id },
      include: { taxonomies: { include: { taxonomy: true } } },
    });
    if (!m) throw new ApiError(404, 'NOT_FOUND', '资料不存在');
    return ok({
      id: m.id,
      title: m.title,
      description: m.description,
      author: m.author,
      fileType: m.fileType,
      coverUrl: m.coverUrl,
      fileKey: m.fileKey,
      pageCount: m.pageCount,
      trialPages: m.trialPages,
      isMemberOnly: m.isMemberOnly,
      isPublished: m.isPublished,
      isDeleted: m.isDeleted,
      sortOrder: m.sortOrder,
      taxonomies: m.taxonomies.map((mt) => mt.taxonomy.id),
    });
  });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    const body = parse(materialMetaSchema, await req.json());
    const m = await prisma.material.findUnique({ where: { id: params.id } });
    if (!m) throw new ApiError(404, 'NOT_FOUND', '资料不存在');

    const data: Record<string, unknown> = {};
    for (const key of [
      'title',
      'description',
      'author',
      'coverUrl',
      'pageCount',
      'trialPages',
      'isMemberOnly',
      'isPublished',
      'sortOrder',
    ] as const) {
      if (body[key] !== undefined) data[key] = body[key];
    }

    // 试看页数变化且为 PDF 时重建试看文件
    if (
      m.fileType === 'PDF' &&
      m.fileKey &&
      body.trialPages !== undefined &&
      body.trialPages !== m.trialPages
    ) {
      data.trialFileKey = await regenerateTrial(m.id, m.fileKey, body.trialPages);
    }

    await prisma.$transaction([
      prisma.material.update({ where: { id: params.id }, data: data as any }),
      ...(body.taxonomyIds
        ? [
            prisma.materialTaxonomy.deleteMany({ where: { materialId: params.id } }),
            prisma.materialTaxonomy.createMany({
              data: body.taxonomyIds.map((id) => ({
                materialId: params.id,
                taxonomyId: id,
              })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);

    return ok({ id: params.id, updated: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    await prisma.material.update({
      where: { id: params.id },
      data: { isDeleted: true, isPublished: false, deletedAt: new Date() },
    });
    return ok({ success: true });
  });
}
