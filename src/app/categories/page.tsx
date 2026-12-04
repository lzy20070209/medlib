import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { prisma } from '@/lib/prisma';
import type { TaxonomyKind } from '@prisma/client';

export const dynamic = 'force-dynamic';

const groups: Array<{ kind: TaxonomyKind; label: string; param: string }> = [
  { kind: 'SUBJECT', label: '科目', param: 'subject' },
  { kind: 'CHAPTER', label: '章节', param: 'chapter' },
  { kind: 'CATEGORY', label: '分类', param: 'category' },
  { kind: 'QUESTION_TYPE', label: '题型', param: 'questionType' },
  { kind: 'TAG', label: '高频考点标签', param: 'tag' },
];

export default async function CategoriesPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const all = await prisma.taxonomy.findMany({
    orderBy: [{ kind: 'asc' }, { sortOrder: 'asc' }],
    include: { _count: { select: { materials: true } } },
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">分类浏览</h1>
      {groups.map((g) => {
        const items = all.filter((t) => t.kind === g.kind);
        if (!items.length) return null;
        return (
          <section key={g.kind}>
            <h2 className="mb-3 text-lg font-semibold">{g.label}</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((t) => (
                <Link key={t.id} href={`/search?${g.param}=${t.id}`} className="card">
                  <div className="font-medium">{t.name}</div>
                  <div className="mt-1 text-xs text-slate-400">{t._count.materials} 份资料</div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {all.length === 0 && <p className="text-sm text-slate-400">管理员尚未创建任何分类</p>}
    </div>
  );
}
