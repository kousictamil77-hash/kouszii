import { NextRequest, NextResponse } from 'next/server';
import { verifySessionTokenEdge } from '@/lib/auth/edgeToken';

const SESSION_COOKIE_NAME = 'fp_session';

const PUBLIC_ADMIN_ROUTES = ['/admin/login', '/admin/access-denied'];
const PUBLIC_ADMIN_API_ROUTES = [
  '/api/admin/login',
  '/api/admin/logout',
  '/api/admin/forgot-password',
];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    PUBLIC_ADMIN_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`)) ||
    PUBLIC_ADMIN_API_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`))
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionTokenEdge(token);

  if (pathname === '/') {
    if (!session) {
      return NextResponse.redirect(new URL('/auth/login', req.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/api/admin')) {
    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Authentication required. Please sign in as administrator.' },
        { status: 401 }
      );
    }
    if (session.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: administrator privileges are required.' },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    if (!session) {
      const loginUrl = new URL('/admin/login', req.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== 'admin') {
      return NextResponse.redirect(new URL('/admin/access-denied', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/admin/:path*', '/api/admin/:path*'],
};
