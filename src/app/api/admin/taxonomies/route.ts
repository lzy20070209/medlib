import { NextRequest } from 'next/server';
import { handle, ok, parse, ApiError } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { taxonomySchema } from '@/lib/validation';
import type { Prisma } from '@prisma/client';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireAdmin();
    const kind = req.nextUrl.searchParams.get('kind');
    const where: Prisma.TaxonomyWhereInput = kind ? { kind: kind as any } : {};
    const items = await prisma.taxonomy.findMany({
      where,
      orderBy: [{ kind: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { materials: true } } },
    });
    return ok({ items });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const body = parse(taxonomySchema, await req.json());
    try {
      const item = await prisma.taxonomy.create({
        data: {
          name: body.name,
          kind: body.kind,
          parentId: body.parentId || null,
          sortOrder: body.sortOrder ?? 0,
        },
      });
      return ok(item);
    } catch (e: any) {
      if (e?.code === 'P2002') throw new ApiError(409, 'CONFLICT', '同类型下名称已存在');
      throw e;
    }
  });
}
