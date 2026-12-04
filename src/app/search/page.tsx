'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import MaterialCard from '@/components/MaterialCard';
import { api } from '@/lib/client';

type Item = {
  id: string;
  title: string;
  description: string;
  fileType: string;
  coverUrl: string | null;
  pageCount: number;
  isMemberOnly: boolean;
  views: number;
  taxonomies: Array<{ id: string; name: string; kind: string }>;
};

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(q.toLowerCase());
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark>{text.slice(idx, idx + q.length)}</mark>
      {text.slice(idx + q.length)}
    </>
  );
}

function SearchInner() {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get('q') || '';
  const [input, setInput] = useState(q);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const filters = ['subject', 'chapter', 'category', 'questionType', 'tag', 'sort'];

  useEffect(() => {
    setInput(q);
    setLoading(true);
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    filters.forEach((f) => {
      const v = params.get(f);
      if (v) qs.set(f, v);
    });
    qs.set('pageSize', '60');
    api<{ items: Item[] }>(`/api/materials?${qs.toString()}`)
      .then((d) => setItems(d.items))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const qs = new URLSearchParams(params.toString());
    if (q) qs.set('q', input);
    else qs.set('q', input);
    router.push(`/search?${qs.toString()}`);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">搜索资料</h1>
      <form onSubmit={submit} className="flex gap-2">
        <input className="input" placeholder="关键词：名称、分类、标签、正文" value={input} onChange={(e) => setInput(e.target.value)} />
        <button className="btn-primary shrink-0">搜索</button>
      </form>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">结果 {items.length} 份</span>
        {['latest', 'popular', 'recommended'].map((s) => (
          <Link
            key={s}
            href={`/search?${(() => { const p = new URLSearchParams(params.toString()); p.set('sort', s); return p.toString(); })()}`}
            className={`tag ${params.get('sort') === s || (!params.get('sort') && s === 'latest') ? '!bg-brand !text-white' : ''}`}
          >
            {s === 'latest' ? '最新' : s === 'popular' ? '热门' : '推荐'}
          </Link>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-slate-400">搜索中…</p>
      ) : items.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div key={item.id}>
              <MaterialCard item={item} />
              <p className="mt-1 line-clamp-1 px-1 text-xs text-slate-500">
                <Highlight text={item.description || item.title} q={q} />
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400">没有找到匹配的资料，换个关键词试试。</p>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="text-slate-500">加载中…</div>}>
      <SearchInner />
    </Suspense>
  );
}
