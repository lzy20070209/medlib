import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

const roleText: Record<string, string> = {
  ADMIN: '管理员',
  MEMBER: '授权会员',
  USER: '普通用户',
};

export default async function MePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const member = user.role === 'ADMIN' || user.role === 'MEMBER';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">个人中心</h1>
      <div className="card">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-brand text-xl font-bold text-white">
            {user.nickname.slice(0, 1)}
          </div>
          <div>
            <div className="text-lg font-semibold">{user.nickname}</div>
            <div className="text-sm text-slate-500">账号：{user.username}</div>
          </div>
          <span className="ml-auto rounded-full bg-teal-50 px-3 py-1 text-sm text-brand dark:bg-teal-950 dark:text-teal-300">
            {roleText[user.role]}
          </span>
        </div>
        <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800 sm:grid-cols-2">
          <div><dt className="text-slate-400">权限状态</dt><dd className="mt-0.5">{user.isActive ? '已开通' : '已关闭'}</dd></div>
          <div>
            <dt className="text-slate-400">有效期</dt>
            <dd className="mt-0.5">{user.expiresAt ? new Date(user.expiresAt).toLocaleDateString('zh-CN') : '长期有效'}</dd>
          </div>
          <div><dt className="text-slate-400">阅读权限</dt><dd className="mt-0.5">{member ? '可阅读全部资料' : '仅可试看前 N 页'}</dd></div>
          <div><dt className="text-slate-400">注册时间</dt><dd className="mt-0.5">{new Date(user.createdAt).toLocaleDateString('zh-CN')}</dd></div>
        </dl>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link href="/me/favorites" className="card hover:!border-brand">
          <div className="text-2xl">★</div>
          <div className="mt-2 font-semibold">我的收藏</div>
          <p className="mt-1 text-xs text-slate-500">查看已收藏的资料</p>
        </Link>
        <Link href="/me/history" className="card hover:!border-brand">
          <div className="text-2xl">🕘</div>
          <div className="mt-2 font-semibold">浏览历史</div>
          <p className="mt-1 text-xs text-slate-500">继续上次的阅读进度</p>
        </Link>
      </div>

      {!member && (
        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
          你是普通用户，仅可试看非会员资料的前若干页。需要阅读全文请联系管理员开通会员权限。
        </p>
      )}
    </div>
  );
}
