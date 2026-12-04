import { handle, ok, parse } from '@/lib/apiResponse';
import { loginSchema } from '@/lib/validation';
import { verifyPassword } from '@/lib/password';
import { createSession } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import { ApiError } from '@/lib/apiResponse';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  return handle(async () => {
    const body = parse(loginSchema, await req.json());
    const user = await prisma.user.findUnique({ where: { username: body.username } });
    if (!user || !(await verifyPassword(body.password, user.passwordHash))) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', '账号或密码错误');
    }
    if (!user.isActive || (user.expiresAt && user.expiresAt < new Date())) {
      throw new ApiError(403, 'ACCOUNT_DISABLED', '账号已关闭或已过期');
    }
    await createSession(user.id);
    return ok({
      id: user.id,
      username: user.username,
      nickname: user.nickname,
      role: user.role,
      expiresAt: user.expiresAt,
    });
  });
}
