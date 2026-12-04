'use client';

import { useEffect, useState } from 'react';
import Reader from '@/components/Reader';
import { api } from '@/lib/client';

type Detail = {
  id: string;
  title: string;
  description: string;
  author: string;
  fileType: string;
  pageCount: number;
  trialPages: number;
  isMemberOnly: boolean;
  views: number;
  updatedAt: string;
  canReadAll: boolean;
  favorited: boolean;
  taxonomies: Array<{ id: string; name: string; kind: string }>;
};

export default function MaterialPage({ params }: { params: { id: string } }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState('');
  const [favorited, setFavorited] = useState(false);

  useEffect(() => {
    api<Detail>(`/api/materials/${params.id}`)
      .then((d) => {
        setDetail(d);
        setFavorited(d.favorited);
      })
      .catch((e: any) => setError(e.message || '加载失败'));
  }, [params.id]);

  async function toggleFavorite() {
    try {
      const r = await api<{ favorited: boolean }>(`/api/materials/${params.id}/favorite`, { method: 'POST' });
      setFavorited(r.favorited);
    } catch (e: any) {
      setError(e.message);
    }
  }

  if (error) return <div className="card text-red-600">{error}</div>;
  if (!detail) return <div className="card text-slate-500">加载中…</div>;

  const date = new Date(detail.updatedAt).toLocaleDateString('zh-CN');

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{detail.title}</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{detail.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>作者：{detail.author || '未标注'}</span>
              <span>·</span>
              <span>更新：{date}</span>
              <span>·</span>
              <span>{detail.pageCount} 页</span>
              <span>·</span>
              <span>{detail.views} 次阅读</span>
              {detail.isMemberOnly && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-700 dark:bg-amber-900 dark:text-amber-300">会员专享</span>}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {detail.taxonomies.map((t) => <span key={t.id} className="tag">#{t.name}</span>)}
            </div>
          </div>
          {detail.canReadAll && (
            <button className={favorited ? 'btn-primary' : 'btn-ghost'} onClick={toggleFavorite}>
              {favorited ? '★ 已收藏' : '☆ 收藏'}
            </button>
          )}
        </div>
      </div>

      <Reader materialId={params.id} />
    </div>
  );
}
