import { handle, ok, parse, ApiError } from '@/lib/apiResponse';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { userUpdateSchema } from '@/lib/validation';
import { hashPassword } from '@/lib/password';

export const runtime = 'nodejs';

function toDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return isNaN(d.getTime()) ? null : d;
}

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    const user = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        histories: {
          orderBy: { updatedAt: 'desc' },
          include: { material: { select: { title: true } } },
        },
      },
    });
    if (!user) throw new ApiError(404, 'NOT_FOUND', '用户不存在');
    return ok({
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      role: user.role,
      isActive: user.isActive,
      expiresAt: user.expiresAt,
      createdAt: user.createdAt,
      histories: user.histories.map((h) => ({
        title: h.material.title,
        lastPage: h.lastPage,
        progress: h.progress,
        updatedAt: h.updatedAt,
      })),
    });
  });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  return handle(async () => {
    await requireAdmin();
    const body = parse(userUpdateSchema, await req.json());
    const data: Record<string, unknown> = {};
    if (body.nickname !== undefined) data.nickname = body.nickname;
    if (body.role !== undefined) data.role = body.role;
    if (body.isActive !== undefined) data.isActive = body.isActive;
    if (body.expiresAt !== undefined) data.expiresAt = toDate(body.expiresAt);
    if (body.password !== undefined) data.passwordHash = await hashPassword(body.password);

    try {
      const user = await prisma.user.update({
        where: { id: params.id },
        data: data as any,
      });
      return ok({
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        role: user.role,
        isActive: user.isActive,
        expiresAt: user.expiresAt,
      });
    } catch (e: any) {
      if (e?.code === 'P2025') throw new ApiError(404, 'NOT_FOUND', '用户不存在');
      throw e;
    }
  });
}
