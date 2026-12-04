'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/client';

type Material = {
  id: string;
  title: string;
  fileType: string;
  pageCount: number;
  trialPages: number;
  isMemberOnly: boolean;
  isPublished: boolean;
  isDeleted: boolean;
  views: number;
  createdAt: string;
};

export default function AdminMaterials() {
  const [items, setItems] = useState<Material[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = () => {
    setLoading(true);
    api<{ items: Material[] }>(`/api/admin/materials?q=${encodeURIComponent(q)}`)
      .then((d) => setItems(d.items))
      .catch((e: any) => setMsg(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function togglePublish(m: Material) {
    try {
      await api(`/api/admin/materials/${m.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isPublished: !m.isPublished }),
      });
      setMsg(m.isPublished ? '已下架' : '已上架');
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  async function softDelete(m: Material) {
    if (!confirm(`确认软删除「${m.title}」？文件仍保留，可彻底删除。`)) return;
    try {
      await api(`/api/admin/materials/${m.id}`, { method: 'DELETE' });
      setMsg('已软删除');
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  async function purge(m: Material) {
    if (!confirm(`⚠️ 彻底删除「${m.title}」？文件与记录将永久删除，不可恢复！`)) return;
    try {
      await api(`/api/admin/materials/${m.id}/purge`, { method: 'POST' });
      setMsg('已彻底删除');
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin/materials/new" className="btn-primary">＋ 新增资料</Link>
        <input className="input max-w-xs" placeholder="按标题筛选" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-ghost" onClick={load}>刷新</button>
        {msg && <span className="text-sm text-brand">{msg}</span>}
      </div>

      {loading ? <p className="text-sm text-slate-400">加载中…</p> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
                <th className="py-2">标题</th><th>类型</th><th>页数/试看</th><th>状态</th><th>浏览</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id} className="border-b border-slate-100 dark:border-slate-800">
                  <td className="py-2 font-medium">{m.title}</td>
                  <td>{m.fileType}</td>
                  <td>{m.pageCount} / {m.trialPages}</td>
                  <td>
                    <span className={m.isPublished ? 'text-green-600' : 'text-slate-400'}>
                      {m.isPublished ? '已上架' : '已下架'}
                    </span>
                    {m.isMemberOnly && <span className="ml-1 text-amber-600">会员</span>}
                    {m.isDeleted && <span className="ml-1 text-red-600">已软删</span>}
                  </td>
                  <td>{m.views}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      <Link href={`/admin/materials/${m.id}/edit`} className="text-brand hover:underline">编辑</Link>
                      <button onClick={() => togglePublish(m)} className="text-slate-500 hover:underline">
                        {m.isPublished ? '下架' : '上架'}
                      </button>
                      <button onClick={() => softDelete(m)} className="text-amber-600 hover:underline">软删</button>
                      <button onClick={() => purge(m)} className="text-red-600 hover:underline">彻底删</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length === 0 && <p className="py-4 text-center text-sm text-slate-400">暂无资料</p>}
        </div>
      )}
    </div>
  );
}
