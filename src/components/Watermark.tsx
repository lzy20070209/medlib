'use client';

import { useMemo } from 'react';

/**
 * 斜向平铺动态水印：内容为「昵称 · 账号 · 日期」。
 * 纯 CSS 背景 + pointer-events-none，不影响阅读操作，仅用于追溯威慑。
 */
export default function Watermark({ text }: { text: string }) {
  const backgroundImage = useMemo(() => {
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200"><text x="-40" y="120" fill="rgba(120,120,120,0.16)" font-size="18" font-family="sans-serif" transform="rotate(-30)">${escaped}</text></svg>`;
    return `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
  }, [text]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20"
      style={{ backgroundImage, backgroundRepeat: 'repeat' }}
    />
  );
}
