import './globals.css';
import Header from '@/components/Header';
import { getCurrentUser } from '@/lib/session';

export const metadata = {
  title: '医学资料库 · 个人复习系统',
  description: '分类、检索与在线阅读你的医学复习资料',
};

const themeInit = `
try {
  const t = localStorage.getItem('theme');
  if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
} catch (e) {}
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const safeUser = user
    ? {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        role: user.role,
        expiresAt: user.expiresAt?.toISOString() || null,
      }
    : null;

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-screen">
        <Header user={safeUser} />
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-10 text-center text-xs text-slate-400">
          医学资料库 · 仅供个人复习使用 · 请勿外传
        </footer>
      </body>
    </html>
  );
}
