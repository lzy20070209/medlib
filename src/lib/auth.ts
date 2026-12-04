import { ApiError } from './apiResponse';
import { getCurrentUser, SafeUser } from './session';

export async function requireUser(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, 'UNAUTHORIZED', '请先登录');
  return user;
}

export async function requireAdmin(): Promise<SafeUser> {
  const user = await requireUser();
  if (user.role !== 'ADMIN') throw new ApiError(403, 'FORBIDDEN', '需要管理员权限');
  return user;
}

export function isMember(user: SafeUser): boolean {
  return user.role === 'ADMIN' || user.role === 'MEMBER';
}
