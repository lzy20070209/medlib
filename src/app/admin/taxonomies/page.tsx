'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

type Taxonomy = {
  id: string;
  name: string;
  kind: string;
  parentId: string | null;
  sortOrder: number;
  _count?: { materials: number };
};

const kinds = [
  { value: 'SUBJECT', label: '科目' },
  { value: 'CHAPTER', label: '章节' },
  { value: 'CATEGORY', label: '分类' },
  { value: 'QUESTION_TYPE', label: '题型' },
  { value: 'TAG', label: '高频考点' },
];
const kindLabel: Record<string, string> = Object.fromEntries(kinds.map((k) => [k.value, k.label]));

export default function TaxonomiesPage() {
  const [items, setItems] = useState<Taxonomy[]>([]);
  const [name, setName] = useState('');
  const [kind, setKind] = useState('SUBJECT');
  const [parentId, setParentId] = useState('');
  const [sortOrder, setSortOrder] = useState(0);
  const [msg, setMsg] = useState('');

  const load = () => {
    api<{ items: Taxonomy[] }>('/api/admin/taxonomies')
      .then((d) => setItems(d.items))
      .catch((e: any) => setMsg(e.message));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api('/api/admin/taxonomies', {
        method: 'POST',
        body: JSON.stringify({ name, kind, parentId: parentId || null, sortOrder: Number(sortOrder) }),
      });
      setName('');
      setMsg('已创建');
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  async function remove(id: string, n: string) {
    if (!confirm(`确认删除「${n}」？`)) return;
    try {
      await api(`/api/admin/taxonomies/${id}`, { method: 'DELETE' });
      setMsg('已删除');
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  async function changeOrder(t: Taxonomy) {
    const v = prompt(`设置「${t.name}」的排序值`, String(t.sortOrder));
    if (v === null) return;
    try {
      await api(`/api/admin/taxonomies/${t.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ sortOrder: Number(v) }),
      });
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-sm">名称</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-sm">类型</label>
          <select className="input" value={kind} onChange={(e) => setKind(e.target.value)}>
            {kinds.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">父级（章节可挂科目）</label>
          <select className="input" value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">无</option>
            {items.filter((i) => i.kind === 'SUBJECT').map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">排序</label>
          <input type="number" className="input !w-24" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
        <button className="btn-primary">添加</button>
        {msg && <span className="text-sm text-brand">{msg}</span>}
      </form>

      {kinds.map((k) => {
        const group = items.filter((t) => t.kind === k.value);
        if (!group.length) return null;
        return (
          <section key={k.value} className="card">
            <h2 className="mb-3 font-semibold">{k.label}</h2>
            <div className="flex flex-wrap gap-2">
              {group.map((t) => (
                <span key={t.id} className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-sm dark:bg-slate-800">
                  {t.name} <span className="text-xs text-slate-400">({t._count?.materials ?? 0})</span>
                  <button className="text-xs text-slate-400 hover:text-brand" onClick={() => changeOrder(t)} title="改排序">⇅</button>
                  <button className="text-xs text-red-500 hover:underline" onClick={() => remove(t.id, t.name)}>×</button>
                </span>
              ))}
            </div>
          </section>
        );
      })}
      {items.length === 0 && <p className="text-sm text-slate-400">还没有分类，先在上方添加。</p>}
    </div>
  );
}
