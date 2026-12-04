'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/admin', label: '统计概览' },
  { href: '/admin/materials', label: '资料管理' },
  { href: '/admin/taxonomies', label: '分类管理' },
  { href: '/admin/users', label: '用户管理' },
];

export default function AdminNav() {
  const path = usePathname();
  return (
    <nav className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
      {links.map((l) => {
        const active = l.href === '/admin' ? path === '/admin' : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-3 py-1.5 text-sm ${active ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'}`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
