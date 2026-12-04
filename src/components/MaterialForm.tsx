'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

type Taxonomy = { id: string; name: string; kind: string };
type Init = {
  id?: string;
  title?: string;
  description?: string;
  author?: string;
  fileType?: string;
  coverUrl?: string | null;
  trialPages?: number;
  sortOrder?: number;
  isMemberOnly?: boolean;
  isPublished?: boolean;
  taxonomyIds?: string[];
};

const kindLabel: Record<string, string> = {
  SUBJECT: '科目', CHAPTER: '章节', CATEGORY: '分类', QUESTION_TYPE: '题型', TAG: '高频考点',
};

export default function MaterialForm({ init }: { init?: Init }) {
  const router = useRouter();
  const editing = !!init?.id;
  const [title, setTitle] = useState(init?.title || '');
  const [description, setDescription] = useState(init?.description || '');
  const [author, setAuthor] = useState(init?.author || '');
  const [fileType, setFileType] = useState(init?.fileType || 'PDF');
  const [coverUrl, setCoverUrl] = useState(init?.coverUrl || '');
  const [trialPages, setTrialPages] = useState(init?.trialPages ?? 5);
  const [sortOrder, setSortOrder] = useState(init?.sortOrder ?? 0);
  const [isMemberOnly, setIsMemberOnly] = useState(init?.isMemberOnly || false);
  const [isPublished, setIsPublished] = useState(init?.isPublished ?? true);
  const [selected, setSelected] = useState<string[]>(init?.taxonomyIds || []);
  const [taxonomies, setTaxonomies] = useState<Taxonomy[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ items: Taxonomy[] }>('/api/admin/taxonomies')
      .then((d) => setTaxonomies(d.items))
      .catch(() => {});
  }, []);

  function toggleTaxonomy(id: string) {
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing && fileType === 'IMAGE' ? files.length === 0 : !file) {
      setMsg('请选择要上传的文件');
      return;
    }
    setSaving(true);
    setMsg('');
    try {
      if (editing) {
        await api(`/api/admin/materials/${init!.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            title, description, author, coverUrl: coverUrl || null,
            trialPages: Number(trialPages), sortOrder: Number(sortOrder),
            isMemberOnly, isPublished, taxonomyIds: selected,
          }),
        });
        const hasNewFile = fileType === 'IMAGE' ? files.length > 0 : !!file;
        if (hasNewFile) {
          const fd = new FormData();
          fd.set('fileType', fileType);
          fd.set('trialPages', String(trialPages));
          if (fileType === 'IMAGE') files.forEach((f) => fd.append('files', f));
          else if (file) fd.append('file', file);
          await api(`/api/admin/materials/${init!.id}/upload`, { method: 'POST', body: fd });
        }
        setMsg('已保存');
      } else {
        const fd = new FormData();
        fd.set('title', title);
        fd.set('description', description);
        fd.set('author', author);
        fd.set('fileType', fileType);
        fd.set('trialPages', String(trialPages));
        fd.set('sortOrder', String(sortOrder));
        fd.set('isMemberOnly', String(isMemberOnly));
        fd.set('isPublished', String(isPublished));
        fd.set('coverUrl', coverUrl);
        fd.set('taxonomyIds', selected.join(','));
        if (fileType === 'IMAGE') files.forEach((f) => fd.append('files', f));
        else if (file) fd.append('file', file);
        await api('/api/admin/materials', { method: 'POST', body: fd });
        setMsg('新增成功');
      }
      router.push('/admin/materials');
      router.refresh();
    } catch (e: any) {
      setMsg(e.message || '保存失败');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm">标题 *</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div>
          <label className="mb-1 block text-sm">作者</label>
          <input className="input" value={author} onChange={(e) => setAuthor(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm">简介</label>
        <textarea className="input min-h-20" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm">文件类型</label>
          <select className="input" value={fileType} onChange={(e) => setFileType(e.target.value)} disabled={editing}>
            <option value="PDF">PDF</option>
            <option value="TEXT">文本（TXT）</option>
            <option value="IMAGE">图片（多页）</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm">封面地址（可选）</label>
          <input className="input" value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="留空则用默认封面" />
        </div>
        <div>
          <label className="mb-1 block text-sm">试看页数</label>
          <input type="number" min={0} className="input" value={trialPages} onChange={(e) => setTrialPages(Number(e.target.value))} />
        </div>
        <div>
          <label className="mb-1 block text-sm">推荐排序（越大越靠前）</label>
          <input type="number" className="input" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-sm">上传文件 {editing && <span className="text-xs text-slate-400">（留空则不替换）</span>}</label>
        {fileType === 'IMAGE' ? (
          <input type="file" accept="image/*" multiple className="input" onChange={(e) => setFiles(Array.from(e.target.files || []))} />
        ) : (
          <input type="file" accept={fileType === 'PDF' ? 'application/pdf' : '.txt,text/plain'} className="input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        )}
      </div>

      <div>
        <label className="mb-2 block text-sm">分类与标签</label>
        <div className="flex flex-wrap gap-2">
          {taxonomies.map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => toggleTaxonomy(t.id)}
              className={`tag ${selected.includes(t.id) ? '!bg-brand !text-white' : ''}`}
            >
              {kindLabel[t.kind]}·{t.name}
            </button>
          ))}
          {taxonomies.length === 0 && <span className="text-xs text-slate-400">请先在「分类管理」创建分类</span>}
        </div>
      </div>

      <div className="flex gap-6">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isMemberOnly} onChange={(e) => setIsMemberOnly(e.target.checked)} />
          会员专享
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} />
          立即上架
        </label>
      </div>

      {msg && <p className="text-sm text-brand">{msg}</p>}
      <div className="flex gap-3">
        <button className="btn-primary" disabled={saving}>{saving ? '保存中…' : '保存'}</button>
        <button type="button" className="btn-ghost" onClick={() => router.back()}>取消</button>
      </div>
    </form>
  );
}
