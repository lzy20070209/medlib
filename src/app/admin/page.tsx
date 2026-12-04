import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const [userCount, materialCount, publishedCount, favoriteCount, viewsAgg, top, recent] =
    await Promise.all([
      prisma.user.count(),
      prisma.material.count({ where: { isDeleted: false } }),
      prisma.material.count({ where: { isDeleted: false, isPublished: true } }),
      prisma.favorite.count(),
      prisma.material.aggregate({ _sum: { views: true }, where: { isDeleted: false } }),
      prisma.material.findMany({
        where: { isDeleted: false },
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

  const stats = [
    { label: '总访问量', value: viewsAgg._sum.views || 0 },
    { label: '用户数', value: userCount },
    { label: '资料数（未删除）', value: materialCount },
    { label: '已上架资料', value: publishedCount },
    { label: '收藏数', value: favoriteCount },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="card">
            <div className="text-2xl font-bold text-brand">{s.value}</div>
            <div className="mt-1 text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-3 font-semibold">热门资料</h2>
          {top.length ? (
            <ol className="space-y-2 text-sm">
              {top.map((t, i) => (
                <li key={t.id} className="flex justify-between">
                  <span>{i + 1}. {t.title}</span>
                  <span className="text-slate-400">{t.views} 次</span>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-slate-400">暂无数据</p>}
        </section>
        <section className="card">
          <h2 className="mb-3 font-semibold">最近用户</h2>
          {recent.length ? (
            <ul className="space-y-2 text-sm">
              {recent.map((u) => (
                <li key={u.id} className="flex justify-between">
                  <span>{u.username}</span>
                  <span className="text-slate-400">{new Date(u.createdAt).toLocaleDateString('zh-CN')}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-400">暂无数据</p>}
        </section>
      </div>
    </div>
  );
}
