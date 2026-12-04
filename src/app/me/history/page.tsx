'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client';

type Item = {
  id: string;
  title: string;
  fileType: string;
  lastPage: number;
  progress: number;
  updatedAt: string;
};

export default function HistoryPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ items: Item[] }>('/api/me/history')
      .then((d) => setItems(d.items))
      .catch((e: any) => setError(e.message));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">浏览历史</h1>
        <Link href="/me" className="text-sm text-brand hover:underline">返回个人中心</Link>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      {items.length ? (
        <div className="space-y-3">
          {items.map((it) => (
            <Link key={it.id} href={`/materials/${it.id}`} className="card block">
              <div className="flex items-center justify-between gap-3">
                <div className="font-semibold">{it.title}</div>
                <span className="text-xs text-slate-400">{new Date(it.updatedAt).toLocaleString('zh-CN')}</span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded bg-slate-100 dark:bg-slate-800">
                <div className="h-1.5 rounded bg-brand" style={{ width: `${Math.round(it.progress * 100)}%` }} />
              </div>
              <div className="mt-1 text-xs text-slate-500">读到第 {it.lastPage} 页 · {Math.round(it.progress * 100)}%</div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-400">还没有阅读记录</p>
      )}
    </div>
  );
}
