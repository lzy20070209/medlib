import { NextRequest } from 'next/server';
import { handle, ok, parse, ApiError } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { userCreateSchema } from '@/lib/validation';
import { hashPassword } from '@/lib/password';

export const runtime = 'nodejs';

function toDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

export async function GET(req: NextRequest) {
  return handle(async () => {
    await requireAdmin();
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, Number(sp.get('page') || 1));
    const pageSize = Math.min(100, Math.max(1, Number(sp.get('pageSize') || 20)));

    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { favorites: true, histories: true } } },
      }),
      prisma.user.count(),
    ]);

    return ok({
      items: rows.map((u) => ({
        id: u.id,
        username: u.username,
        nickname: u.nickname,
        role: u.role,
        isActive: u.isActive,
        expiresAt: u.expiresAt,
        createdAt: u.createdAt,
        favoriteCount: u._count.favorites,
        historyCount: u._count.histories,
      })),
      total,
      page,
      pageSize,
    });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    await requireAdmin();
    const body = parse(userCreateSchema, await req.json());
    const passwordHash = await hashPassword(body.password);
    try {
      const user = await prisma.user.create({
        data: {
          username: body.username,
          nickname: body.nickname,
          passwordHash,
          role: body.role,
          isActive: body.isActive,
          expiresAt: toDate(body.expiresAt),
        },
      });
      return ok({
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        role: user.role,
      });
    } catch (e: any) {
      if (e?.code === 'P2002') throw new ApiError(409, 'CONFLICT', '账号已存在');
      throw e;
    }
  });
}
