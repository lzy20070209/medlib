'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client';

type Item = {
  id: string;
  title: string;
  coverUrl: string | null;
  fileType: string;
  isMemberOnly: boolean;
  createdAt: string;
};

export default function FavoritesPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ items: Item[] }>('/api/me/favorites')
      .then((d) => setItems(d.items))
      .catch((e: any) => setError(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">我的收藏</h1>
        <Link href="/me" className="text-sm text-brand hover:underline">返回个人中心</Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {items.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((it) => (
            <Link key={it.id} href={`/materials/${it.id}`} className="card">
              <div className="font-semibold">{it.title}</div>
              <div className="mt-1 text-xs text-slate-500">
                收藏于 {new Date(it.createdAt).toLocaleDateString('zh-CN')}
                {it.isMemberOnly && ' · 会员专享'}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400">还没有收藏任何资料</p>
      )}
    </div>
  );
}
