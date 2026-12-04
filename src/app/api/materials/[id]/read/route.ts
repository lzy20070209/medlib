import { handle, ok } from '@/lib/apiResponse';
import { ApiError } from '@/lib/apiResponse';
import { requireUser, isMember } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getSignedObjectUrl } from '@/lib/storage';

export const runtime = 'nodejs';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    const user = await requireUser();
    const m = await prisma.material.findFirst({
      where: { id: params.id, isDeleted: false, isPublished: true },
    });
    if (!m) throw new ApiError(404, 'NOT_FOUND', '资料不存在或已下架');

    const full = isMember(user);
    // 会员专享：非会员直接拒绝，绝不返回任何正文/文件地址
    if (m.isMemberOnly && !full) {
      throw new ApiError(403, 'MEMBER_REQUIRED', '该资料为会员专享，请先开通权限');
    }

    const limit = full ? m.pageCount : Math.min(m.trialPages, m.pageCount);

    await prisma.material.update({
      where: { id: m.id },
      data: { views: { increment: 1 } },
    });

    const existingHistory = await prisma.history.findUnique({
      where: { userId_materialId: { userId: user.id, materialId: m.id } },
    });

    let pdfUrl: string | null = null;
    const pages: Array<{ pageNumber: number; text: string | null; imageUrl: string | null }> = [];

    if (m.fileType === 'PDF') {
      const key = full ? m.fileKey : m.trialFileKey || m.fileKey;
      pdfUrl = key ? await getSignedObjectUrl(key, 300) : null;
    } else {
      const rows = await prisma.materialPage.findMany({
        where: { materialId: m.id, pageNumber: { lte: Math.max(limit, 1) } },
        orderBy: { pageNumber: 'asc' },
      });
      for (const r of rows) {
        pages.push({
          pageNumber: r.pageNumber,
          text: r.text,
          imageUrl: r.imageKey ? await getSignedObjectUrl(r.imageKey, 300) : null,
        });
      }
    }

    // 只有会员/管理员记录阅读进度
    if (full) {
      const startPage = Math.min(existingHistory?.lastPage || 1, Math.max(limit, 1));
      await prisma.history.upsert({
        where: { userId_materialId: { userId: user.id, materialId: m.id } },
        create: {
          userId: user.id,
          materialId: m.id,
          lastPage: startPage,
          progress: m.pageCount > 0 ? startPage / m.pageCount : 0,
        },
        update: {},
      });
    }

    const date = new Date().toISOString().slice(0, 10);
    return ok({
      material: {
        id: m.id,
        title: m.title,
        description: m.description,
        author: m.author,
        fileType: m.fileType,
        coverUrl: m.coverUrl,
        pageCount: m.pageCount,
        trialPages: m.trialPages,
        isMemberOnly: m.isMemberOnly,
        views: m.views + 1,
        updatedAt: m.updatedAt,
      },
      canReadAll: full,
      trialPages: m.trialPages,
      totalPageCount: m.pageCount,
      visiblePageCount: limit,
      resumePage: full ? Math.min(existingHistory?.lastPage || 1, Math.max(limit, 1)) : 1,
      pdfUrl,
      pages,
      watermark: `${user.nickname} · ${user.username} · ${date}`,
      locked: !full,
    });
  });
}
