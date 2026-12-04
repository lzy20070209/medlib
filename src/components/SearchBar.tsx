'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function SearchBar({ defaultValue = '', size = 'normal' }: { defaultValue?: string; size?: 'normal' | 'large' }) {
  const router = useRouter();
  const [q, setQ] = useState(defaultValue);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        router.push(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
      className="flex w-full gap-2"
    >
      <input
        className={`input ${size === 'large' ? '!py-3 !text-base' : ''}`}
        placeholder="搜索资料名称、分类、标签或正文关键词"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button type="submit" className={`btn-primary shrink-0 ${size === 'large' ? '!px-6' : ''}`}>
        搜索
      </button>
    </form>
  );
}
