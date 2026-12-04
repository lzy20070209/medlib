import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import AdminNav from '@/components/AdminNav';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'ADMIN') redirect('/');

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">管理后台</h1>
      <AdminNav />
      {children}
    </div>
  );
}
