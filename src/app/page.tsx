import Link from 'next/link';
import { redirect } from 'next/navigation';
import SearchBar from '@/components/SearchBar';
import MaterialCard from '@/components/MaterialCard';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [latest, popular, recommended, categories, counts] = await Promise.all([
    prisma.material.findMany({
      where: { isDeleted: false, isPublished: true },
      orderBy: { createdAt: 'desc' },
      take: 8,
    }),
    prisma.material.findMany({
      where: { isDeleted: false, isPublished: true },
      orderBy: { views: 'desc' },
      take: 8,
    }),
    prisma.material.findMany({
      where: { isDeleted: false, isPublished: true },
      orderBy: { sortOrder: 'desc' },
      take: 8,
    }),
    prisma.taxonomy.findMany({
      orderBy: [{ kind: 'asc' }, { sortOrder: 'asc' }],
      take: 24,
    }),
    Promise.all([
      prisma.material.count({ where: { isDeleted: false, isPublished: true } }),
      prisma.user.count(),
    ]),
  ]);

  const mapItems = (rows: typeof latest) =>
    rows.map((m) => ({
      id: m.id,
      title: m.title,
      description: m.description,
      fileType: m.fileType,
      coverUrl: m.coverUrl,
      pageCount: m.pageCount,
      isMemberOnly: m.isMemberOnly,
      views: m.views,
      createdAt: m.createdAt?.toISOString(),
    }));

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-gradient-to-br from-teal-50 to-white p-8 dark:from-slate-900 dark:to-slate-950">
        <h1 className="text-2xl font-bold">你好，{user.nickname}</h1>
        <p className="mt-1 text-sm text-slate-500">共 {counts[0]} 份资料 · {counts[1]} 位用户，开始今天的复习吧</p>
        <div className="mt-5 max-w-2xl"><SearchBar size="large" /></div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">分类导航</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/search?${c.kind.toLowerCase()}=${c.id}`}
              className="tag hover:!bg-brand hover:!text-white"
            >
              {c.name}
            </Link>
          ))}
          {categories.length === 0 && (
            <span className="text-sm text-slate-400">管理员尚未创建分类</span>
          )}
        </div>
      </section>

      <Section title="最新上传" items={mapItems(latest)} />
      <Section title="热门资料" items={mapItems(popular)} />
      <Section title="推荐资料" items={mapItems(recommended)} />
    </div>
  );
}

function Section({ title, items }: { title: string; items: any[] }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link href="/search" className="text-sm text-brand hover:underline">查看全部 →</Link>
      </div>
      {items.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => <MaterialCard key={item.id} item={item} />)}
        </div>
      ) : (
        <p className="text-sm text-slate-400">暂无资料</p>
      )}
    </section>
  );
}
