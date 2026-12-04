'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/client';

type User = {
  id: string;
  username: string;
  nickname: string;
  role: string;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
  favoriteCount: number;
  historyCount: number;
};

export default function UsersPage() {
  const [items, setItems] = useState<User[]>([]);
  const [form, setForm] = useState({
    username: '', nickname: '', password: '', role: 'MEMBER', isActive: true, expiresAt: '',
  });
  const [msg, setMsg] = useState('');
  const [detail, setDetail] = useState<any>(null);

  const load = () => {
    api<{ items: User[] }>('/api/admin/users')
      .then((d) => setItems(d.items))
      .catch((e: any) => setMsg(e.message));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        }),
      });
      setForm({ username: '', nickname: '', password: '', role: 'MEMBER', isActive: true, expiresAt: '' });
      setMsg('账号已创建');
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  async function patch(id: string, data: any, tip: string) {
    try {
      await api(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
      setMsg(tip);
      load();
    } catch (e: any) { setMsg(e.message); }
  }

  async function viewHistory(id: string, name: string) {
    try {
      const d = await api<any>(`/api/admin/users/${id}`);
      setDetail({ name, histories: d.histories });
    } catch (e: any) { setMsg(e.message); }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={add} className="card space-y-3">
        <h2 className="font-semibold">新增账号</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input className="input" placeholder="账号" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <input className="input" placeholder="昵称" value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
          <input className="input" placeholder="密码（至少6位）" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="MEMBER">授权会员</option>
            <option value="USER">普通用户</option>
            <option value="ADMIN">管理员</option>
          </select>
          <input type="datetime-local" className="input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} title="有效期（留空为长期）" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            开通权限
          </label>
        </div>
        <button className="btn-primary">创建账号</button>
        {msg && <span className="ml-3 text-sm text-brand">{msg}</span>}
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-slate-500 dark:border-slate-700">
              <th className="py-2">账号</th><th>昵称</th><th>角色</th><th>权限</th><th>有效期</th><th>记录</th><th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id} className="border-b border-slate-100 dark:border-slate-800">
                <td className="py-2 font-medium">{u.username}</td>
                <td>{u.nickname}</td>
                <td>{u.role === 'MEMBER' ? '会员' : u.role === 'ADMIN' ? '管理员' : '普通'}</td>
                <td>
                  <button
                    onClick={() => patch(u.id, { isActive: !u.isActive }, u.isActive ? '已关闭' : '已开通')}
                    className={u.isActive ? 'text-green-600 hover:underline' : 'text-red-600 hover:underline'}
                  >
                    {u.isActive ? '已开通' : '已关闭'}
                  </button>
                </td>
                <td className="text-xs">{u.expiresAt ? new Date(u.expiresAt).toLocaleDateString('zh-CN') : '长期'}</td>
                <td>
                  <button className="text-brand hover:underline" onClick={() => viewHistory(u.id, u.username)}>
                    收藏{u.favoriteCount}/历史{u.historyCount}
                  </button>
                </td>
                <td>
                  <div className="flex gap-2">
                    <button className="text-brand hover:underline" onClick={() => {
                      const role = prompt('设置角色（MEMBER/USER/ADMIN）', u.role);
                      if (role) patch(u.id, { role }, '角色已更新');
                    }}>改角色</button>
                    <button className="text-amber-600 hover:underline" onClick={() => {
                      const d = prompt('输入新密码（至少6位，留空取消）');
                      if (d) patch(u.id, { password: d }, '密码已重置');
                    }}>改密码</button>
                    <button className="text-slate-500 hover:underline" onClick={() => {
                      const v = prompt('有效期，如 2027-01-01；留空为长期', '');
                      patch(u.id, { expiresAt: v ? new Date(v).toISOString() : null }, '有效期已更新');
                    }}>改期限</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && <p className="py-4 text-center text-sm text-slate-400">暂无用户</p>}
      </div>

      {detail && (
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">「{detail.name}」的浏览记录</h2>
            <button className="text-sm text-slate-500" onClick={() => setDetail(null)}>关闭</button>
          </div>
          {detail.histories.length ? (
            <ul className="space-y-1 text-sm">
              {detail.histories.map((h: any, i: number) => (
                <li key={i} className="flex justify-between">
                  <span>{h.title} · 第{h.lastPage}页</span>
                  <span className="text-slate-400">{new Date(h.updatedAt).toLocaleString('zh-CN')}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-slate-400">暂无浏览记录</p>}
        </div>
      )}
    </div>
  );
}
