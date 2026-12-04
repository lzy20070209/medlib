'use client';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

export async function api<T = any>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers || {}),
    },
  });
  const json = (await res.json()) as ApiResult<T>;
  if (!json.ok) {
    throw new Error((json as any).error?.message || '请求失败');
  }
  return json.data;
}
