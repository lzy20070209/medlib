'use client';

import { useEffect, useState } from 'react';
import MaterialForm from '@/components/MaterialForm';
import { api } from '@/lib/client';

export default function EditMaterialPage({ params }: { params: { id: string } }) {
  const [init, setInit] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api<any>(`/api/admin/materials/${params.id}`)
      .then(setInit)
      .catch((e: any) => setError(e.message));
  }, [params.id]);

  if (error) return <div className="card text-red-600">{error}</div>;
  if (!init) return <div className="card text-slate-500">加载中…</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">编辑资料</h2>
      <MaterialForm init={init} />
    </div>
  );
}
