'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SearchBar from './SearchBar';
import ThemeToggle from './ThemeToggle';
import { api } from '@/lib/client';

export type HeaderUser = {
  id: string;
  username: string;
  nickname: string;
  role: 'ADMIN' | 'MEMBER' | 'USER';
  expiresAt: string | null;
};

const roleText: Record<string, string> = {
  ADMIN: '管理员',
  MEMBER: '授权会员',
  USER: '普通用户',
};

export default function Header({ user }: { user: HeaderUser | null }) {
  const router = useRouter();

  async function logout() {
    await api('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight text-brand">
          医学资料库
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link href="/" className="hover:text-brand">首页</Link>
          <Link href="/categories" className="hover:text-brand">分类</Link>
          <Link href="/search" className="hover:text-brand">搜索</Link>
          {user && <Link href="/me" className="hover:text-brand">我的</Link>}
          {user?.role === 'ADMIN' && (
            <Link href="/admin" className="font-medium text-teal-700 hover:underline dark:text-teal-400">
              管理后台
            </Link>
          )}
        </nav>
        <div className="ml-auto hidden w-72 md:block">
          <SearchBar />
        </div>
        <ThemeToggle />
        {user ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">
              {user.nickname} · {roleText[user.role]}
            </span>
            <button onClick={logout} className="btn-ghost !px-3 !py-1">退出</button>
          </div>
        ) : (
          <Link href="/login" className="btn-primary !py-1.5">登录</Link>
        )}
      </div>
    </header>
  );
}
