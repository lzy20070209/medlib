'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import Watermark from './Watermark';

type Page = { pageNumber: number; text: string | null; imageUrl: string | null };
type ReadData = {
  material: { id: string; title: string; fileType: string; pageCount: number };
  canReadAll: boolean;
  trialPages: number;
  totalPageCount: number;
  visiblePageCount: number;
  resumePage: number;
  pdfUrl: string | null;
  pages: Page[];
  watermark: string;
  locked: boolean;
};

export default function Reader({ materialId }: { materialId: string }) {
  const [data, setData] = useState<ReadData | null>(null);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1.2);
  const [fontSize, setFontSize] = useState(18);
  const [night, setNight] = useState(false);
  const [toast, setToast] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pdfRef = useRef<any>(null);
  const renderRef = useRef<any>(null);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 2200);
  }, []);

  useEffect(() => {
    api<ReadData>(`/api/materials/${materialId}/read`)
      .then((d) => {
        setData(d);
        const start = Math.min(d.resumePage || 1, d.visiblePageCount || 1);
        setPage(Math.max(1, start));
      })
      .catch((e: any) => {
        const msg = e?.message || '加载失败';
        setError({ code: msg.includes('会员') ? 'MEMBER_REQUIRED' : 'ERROR', message: msg });
      });
  }, [materialId]);

  // PDF.js：加载文档并渲染当前页
  useEffect(() => {
    if (!data || data.material.fileType !== 'PDF' || !data.pdfUrl) return;
    let cancelled = false;
    (async () => {
      const pdfjs: any = await import('pdfjs-dist');
      const workerSrc =
        (window as any).__PDF_WORKER__ || '/pdf.worker.min.mjs';
      pdfjs.GlobalWorkerOptions.workerSrc = workerSrc;
      const task = pdfjs.getDocument({ url: data.pdfUrl! });
      const pdf = await task.promise;
      if (cancelled) return;
      pdfRef.current = pdf;
      if (page > pdf.numPages) setPage(pdf.numPages);
    })().catch(() => flash('PDF 加载失败，请稍后重试'));
    return () => {
      cancelled = true;
      try { renderRef.current?.cancel(); } catch {}
    };
    // 仅在 pdfUrl 变化时加载文档
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.pdfUrl]);

  const renderPdfPage = useCallback(async () => {
    if (!pdfRef.current || !canvasRef.current) return;
    try { renderRef.current?.cancel(); } catch {}
    const pdf = pdfRef.current;
    const p = await pdf.getPage(page);
    const viewport = p.getViewport({ scale: zoom });
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = viewport.width * dpr;
    canvas.height = viewport.height * dpr;
    canvas.style.width = `${viewport.width}px`;
    canvas.style.height = `${viewport.height}px`;
    ctx.scale(dpr, dpr);
    renderRef.current = p.render({ canvasContext: ctx, viewport });
    await renderRef.current.promise;
  }, [page, zoom]);

  useEffect(() => {
    if (data?.material.fileType === 'PDF') renderPdfPage();
  }, [renderPdfPage, data?.material.fileType]);

  // 进度记忆：会员翻页后写入历史
  useEffect(() => {
    if (!data || !data.canReadAll) return;
    const timer = window.setTimeout(() => {
      api(`/api/me/history/${materialId}`, {
        method: 'PUT',
        body: JSON.stringify({
          lastPage: page,
          progress: data.totalPageCount > 0 ? page / data.totalPageCount : 0,
        }),
      }).catch(() => {});
    }, 400);
    return () => window.clearTimeout(timer);
  }, [page, data, materialId]);

  // 防复制 / 禁长按 / 截屏提示（截屏无法真正阻止，仅提示）
  useEffect(() => {
    const onContext = (e: Event) => e.preventDefault();
    const onSelect = (e: Event) => e.preventDefault();
    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      flash('本站内容禁止复制');
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen') flash('检测到截屏操作，请勿外传资料');
      if ((e.ctrlKey || e.metaKey) && ['s', 'p'].includes(e.key.toLowerCase())) {
        e.preventDefault();
        flash('本站不提供下载或打印');
      }
    };
    const onVis = () => {
      if (document.hidden) flash('请勿截屏或录屏外传资料');
    };
    document.addEventListener('contextmenu', onContext);
    document.addEventListener('selectstart', onSelect);
    document.addEventListener('copy', onCopy);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('contextmenu', onContext);
      document.removeEventListener('selectstart', onSelect);
      document.removeEventListener('copy', onCopy);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [flash]);

  if (error) {
    return (
      <div className="card text-center">
        <div className="text-4xl">🔒</div>
        <h2 className="mt-3 text-lg font-semibold">{error.message}</h2>
        <p className="mt-2 text-sm text-slate-500">
          {error.code === 'MEMBER_REQUIRED'
            ? '请联系管理员开通会员权限后再阅读。'
            : '请刷新页面或重新登录。'}
        </p>
      </div>
    );
  }

  if (!data) {
    return <div className="card text-center text-slate-500">正在加载阅读器…</div>;
  }

  const { material } = data;
  const isPdf = material.fileType === 'PDF';
  const total = data.visiblePageCount;
  const canPrev = page > 1;
  const canNext = page < total;
  const currentImage = data.pages.find((p) => p.pageNumber === page);

  function goto(n: number) {
    const v = Math.min(Math.max(1, n), total);
    setPage(v);
  }

  return (
    <div className={night ? 'dark' : ''}>
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg">
          {toast}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className="btn-ghost" onClick={() => goto(page - 1)} disabled={!canPrev}>← 上一页</button>
        <span className="text-sm text-slate-600 dark:text-slate-300">
          第 {page} / {total} 页
        </span>
        <button className="btn-ghost" onClick={() => goto(page + 1)} disabled={!canNext}>下一页 →</button>
        <input
          type="number"
          min={1}
          max={total}
          value={page}
          onChange={(e) => goto(Number(e.target.value))}
          className="input !w-20"
          title="目录跳页"
        />
        <span className="text-xs text-slate-400">跳转</span>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          {isPdf ? (
            <>
              <button className="btn-ghost !px-3" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))}>－</button>
              <span className="text-xs text-slate-500">{Math.round(zoom * 100)}%</span>
              <button className="btn-ghost !px-3" onClick={() => setZoom((z) => Math.min(3, +(z + 0.2).toFixed(2)))}>＋</button>
            </>
          ) : (
            <>
              <button className="btn-ghost !px-3" onClick={() => setFontSize((f) => Math.max(12, f - 2))}>A－</button>
              <span className="text-xs text-slate-500">字号 {fontSize}</span>
              <button className="btn-ghost !px-3" onClick={() => setFontSize((f) => Math.min(36, f + 2))}>A＋</button>
            </>
          )}
          <button className="btn-ghost" onClick={() => setNight((n) => !n)}>
            {night ? '☀️ 日间' : '🌙 夜间'}
          </button>
        </div>
      </div>

      <div className="mb-3 h-1.5 w-full rounded bg-slate-200 dark:bg-slate-800">
        <div className="h-1.5 rounded bg-brand transition-all" style={{ width: `${(page / Math.max(total, 1)) * 100}%` }} />
      </div>

      <div className="reader-protect relative overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        {isPdf ? (
          <div className="flex min-h-[60vh] justify-center overflow-auto bg-slate-100 p-4 dark:bg-slate-950">
            <canvas ref={canvasRef} className="bg-white shadow-md" />
          </div>
        ) : currentImage?.imageUrl ? (
          <div className="flex min-h-[60vh] items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
            <img
              src={currentImage.imageUrl}
              alt="资料页"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              className="max-h-[75vh] w-auto object-contain shadow-md"
            />
          </div>
        ) : (
          <article
            className="mx-auto max-w-3xl whitespace-pre-wrap px-6 py-10 font-serif leading-loose"
            style={{ fontSize: `${fontSize}px` }}
          >
            {currentImage?.text || '（本页暂无文本内容）'}
          </article>
        )}
        <Watermark text={data.watermark} />
      </div>

      {data.locked && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-5 text-center dark:border-amber-800 dark:bg-amber-950/40">
          <div className="text-2xl">🔒</div>
          <h3 className="mt-2 font-semibold text-amber-800 dark:text-amber-300">试看结束</h3>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-400">
            非会员仅可阅读前 {data.trialPages} 页，剩余 {data.totalPageCount - data.visiblePageCount} 页需开通权限。
          </p>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-500">请联系管理员开通会员后即可阅读全文。</p>
        </div>
      )}
    </div>
  );
}
