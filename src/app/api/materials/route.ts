import { NextRequest } from 'next/server';
import { Prisma, TaxonomyKind } from '@prisma/client';
import { handle, ok } from '@/lib/apiResponse';
import { requireUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireUser();
    const sp = req.nextUrl.searchParams;
    const q = (sp.get('q') || '').trim();
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(60, Math.max(1, Number(sp.get('pageSize') || 12)));
    const sort = sp.get('sort') || 'latest';

    const and: Prisma.MaterialWhereInput[] = [];
    if (q) {
      and.push({
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { author: { contains: q, mode: 'insensitive' } },
          { taxonomies: { some: { taxonomy: { name: { contains: q, mode: 'insensitive' } } } } },
          { pages: { some: { text: { contains: q, mode: 'insensitive' } } } },
        ],
      });
    }

    const idKinds: Array<[string, string]> = [
      ['subject', 'SUBJECT'],
      ['chapter', 'CHAPTER'],
      ['category', 'CATEGORY'],
      ['questionType', 'QUESTION_TYPE'],
      ['tag', 'TAG'],
    ];
    for (const [param, kind] of idKinds) {
      const id = sp.get(param);
      if (id) {
        and.push({
          taxonomies: {
            some: { taxonomy: { id, kind: kind as TaxonomyKind } },
          },
        });
      }
    }

    const where: Prisma.MaterialWhereInput = {
      isDeleted: false,
      isPublished: true,
      AND: and,
    };

    const orderBy: Prisma.MaterialOrderByWithRelationInput =
      sort === 'popular'
        ? { views: 'desc' }
        : sort === 'recommended'
          ? { sortOrder: 'desc' }
          : { createdAt: 'desc' };

    const [rows, total] = await Promise.all([
      prisma.material.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { taxonomies: { include: { taxonomy: true } } },
      }),
      prisma.material.count({ where }),
    ]);

    return ok({
      items: rows.map((m) => ({
        id: m.id,
        title: m.title,
        description: m.description,
        author: m.author,
        fileType: m.fileType,
        coverUrl: m.coverUrl,
        pageCount: m.pageCount,
        isMemberOnly: m.isMemberOnly,
        views: m.views,
        sortOrder: m.sortOrder,
        createdAt: m.createdAt,
        taxonomies: m.taxonomies.map((mt) => ({
          id: mt.taxonomy.id,
          name: mt.taxonomy.name,
          kind: mt.taxonomy.kind,
        })),
      })),
      total,
      page,
      pageSize,
    });
  });
}
