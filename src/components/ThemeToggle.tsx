'use client';

import { useEffect, useState } from 'react';

export default function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains('dark'));
  }, []);

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  }

  return (
    <button
      onClick={toggle}
      className="btn-ghost !px-3"
      title={dark ? '切换到日间模式' : '切换到夜间模式'}
      aria-label="切换夜间模式"
    >
      {dark ? '☀️ 日间' : '🌙 夜间'}
    </button>
  );
}
