import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const token = req.cookies.get('medlib_session')?.value;
  const path = req.nextUrl.pathname;

  // 只做粗粒度判断；真正的会话/角色校验在页面与 API 服务端完成
  if (!token && (path.startsWith('/admin') || path.startsWith('/me') || path.startsWith('/materials') || path.startsWith('/categories') || path.startsWith('/search'))) {
    const url = req.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', path);
    return NextResponse.redirect(url);
  }

  if (token && path === '/login') {
    const url = req.nextUrl.clone();
    url.pathname = '/';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/me/:path*',
    '/materials/:path*',
    '/categories/:path*',
    '/search/:path*',
    '/login',
  ],
};
