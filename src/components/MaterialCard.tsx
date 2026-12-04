import Link from 'next/link';

export type CardItem = {
  id: string;
  title: string;
  description?: string;
  fileType: string;
  coverUrl?: string | null;
  pageCount?: number;
  isMemberOnly: boolean;
  views?: number;
  createdAt?: string;
  taxonomies?: Array<{ id: string; name: string; kind: string }>;
  progress?: number;
  lastPage?: number;
};

const typeText: Record<string, string> = {
  PDF: 'PDF',
  IMAGE: '图片',
  TEXT: '文本',
};

export default function MaterialCard({ item }: { item: CardItem }) {
  return (
    <Link href={`/materials/${item.id}`} className="card block hover:!border-brand">
      <div className="mb-3 flex h-32 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-teal-50 to-slate-100 text-center dark:from-slate-800 dark:to-slate-900">
        {item.coverUrl ? (
          // 封面仅作为展示，阅读内容仍走后端鉴权
          <img src={item.coverUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <div>
            <div className="text-2xl font-serif text-brand">{item.title.slice(0, 2)}</div>
            <div className="mt-1 text-xs text-slate-400">{typeText[item.fileType] || item.fileType}</div>
          </div>
        )}
      </div>
      <h3 className="line-clamp-1 font-semibold">{item.title}</h3>
      {item.description && (
        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
      )}
      {item.progress !== undefined && (
        <div className="mt-2 h-1.5 w-full rounded bg-slate-100 dark:bg-slate-800">
          <div className="h-1.5 rounded bg-brand" style={{ width: `${Math.round(item.progress * 100)}%` }} />
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span className="tag">{typeText[item.fileType] || item.fileType}</span>
        {item.pageCount ? <span className="tag">{item.pageCount} 页</span> : null}
        {item.isMemberOnly && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-700 dark:bg-amber-900 dark:text-amber-300">会员专享</span>}
        {item.lastPage !== undefined && <span className="tag">读到第 {item.lastPage} 页</span>}
        <span className="ml-auto">{item.views ?? 0} 次阅读</span>
      </div>
      {item.taxonomies && item.taxonomies.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {item.taxonomies.slice(0, 4).map((t) => (
            <span key={t.id} className="text-[11px] text-slate-400">#{t.name}</span>
          ))}
        </div>
      )}
    </Link>
  );
}
