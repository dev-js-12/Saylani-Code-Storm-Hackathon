import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const ROLE_HOME: Record<string, string> = {
  CITIZEN: '/citizen/dashboard',
  ADMIN: '/admin/dashboard',
  FIELD_WORKER: '/field-worker/dashboard',
  NGO: '/ngo/dashboard',
  BUSINESS: '/business/dashboard',
  TANKER_PROVIDER: '/tanker/dashboard',
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('ww_token')?.value;
  const role = request.cookies.get('ww_role')?.value;

  const isCitizen = pathname.startsWith('/citizen');
  const isAdmin = pathname.startsWith('/admin');
  const isWorker = pathname.startsWith('/field-worker');
  const isNgo = pathname.startsWith('/ngo/') && !pathname.startsWith('/ngo/register');
  const isBusiness = pathname.startsWith('/business');
  const isTanker = pathname.startsWith('/tanker');

  if ((isCitizen || isAdmin || isWorker || isNgo || isBusiness || isTanker) && !token) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('next', pathname);
    return NextResponse.redirect(url);
  }

  if (isCitizen && role && role !== 'CITIZEN') {
    return NextResponse.redirect(new URL(ROLE_HOME[role] || '/login', request.url));
  }
  if (isAdmin && role && role !== 'ADMIN') {
    return NextResponse.redirect(new URL(ROLE_HOME[role] || '/login', request.url));
  }
  if (isWorker && role && role !== 'FIELD_WORKER') {
    return NextResponse.redirect(new URL(ROLE_HOME[role] || '/login', request.url));
  }
  if (isNgo && role && role !== 'NGO') {
    return NextResponse.redirect(new URL(ROLE_HOME[role] || '/login', request.url));
  }
  if (isBusiness && role && role !== 'BUSINESS') {
    return NextResponse.redirect(new URL(ROLE_HOME[role] || '/login', request.url));
  }
  if (isTanker && role && role !== 'TANKER_PROVIDER') {
    return NextResponse.redirect(new URL(ROLE_HOME[role] || '/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/citizen/:path*',
    '/admin/:path*',
    '/field-worker/:path*',
    '/ngo/:path*',
    '/business/:path*',
    '/tanker/:path*',
    '/login',
    '/register',
    '/register/:path*',
  ],
};
