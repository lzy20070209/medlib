import { handle, ok } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    const [userCount, materialCount, publishedCount, favoriteCount, viewsAgg, topMaterials, recentUsers] =
      await Promise.all([
        prisma.user.count(),
        prisma.material.count({ where: { isDeleted: false } }),
        prisma.material.count({ where: { isDeleted: false, isPublished: true } }),
        prisma.favorite.count(),
        prisma.material.aggregate({ _sum: { views: true }, where: { isDeleted: false } }),
        prisma.material.findMany({
          where: { isDeleted: false, isPublished: true },
          orderBy: { views: 'desc' },
          take: 8,
          select: { id: true, title: true, views: true },
        }),
        prisma.user.findMany({
          orderBy: { createdAt: 'desc' },
          take: 8,
          select: { id: true, username: true, createdAt: true },
        }),
      ]);

    return ok({
      userCount,
      materialCount,
      publishedCount,
      totalViews: viewsAgg._sum.views || 0,
      favoriteCount,
      topMaterials,
      recentUsers,
    });
  });
}
