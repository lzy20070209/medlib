import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const COOKIE_NAME = 'medlib_session';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 天

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function createSession(userId: string): Promise<void> {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + MAX_AGE * 1000);
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt },
  });
  cookies().set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export async function destroySession(): Promise<void> {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  }
  cookies().delete(COOKIE_NAME);
}

export type SafeUser = {
  id: string;
  username: string;
  nickname: string;
  role: 'ADMIN' | 'MEMBER' | 'USER';
  isActive: boolean;
  expiresAt: Date | null;
  createdAt: Date;
};

export async function getCurrentUser(): Promise<SafeUser | null> {
  const token = cookies().get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) return null;

  const u = session.user;
  if (!u.isActive) return null;
  if (u.expiresAt && u.expiresAt < new Date()) return null;

  return {
    id: u.id,
    username: u.username,
    nickname: u.nickname,
    role: u.role,
    isActive: u.isActive,
    expiresAt: u.expiresAt,
    createdAt: u.createdAt,
  };
}
