import { NextResponse, type NextRequest } from 'next/server';

const COOKIE_NAME = 'fiscycle_session';
const PROTECTED_PREFIXES = ['/mitra', '/b2b', '/b2c', '/admin', '/desktop'];

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function verifySessionCookie(rawValue: string | undefined): Promise<boolean> {
  if (!rawValue) return false;
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return false;

  const parts = rawValue.split('.');
  if (parts.length !== 3) return false;
  const [userId, expiresStr, signature] = parts;
  if (!userId || !expiresStr || !signature) return false;

  const expires = Number(expiresStr);
  if (!Number.isFinite(expires) || expires <= Date.now() / 1000) return false;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${userId}.${expiresStr}`));
  const expected = toBase64Url(new Uint8Array(sigBuf));

  if (expected.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value;
  const valid = await verifySessionCookie(token);

  if (!valid) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = '/auth/login';
    loginUrl.search = `?next=${encodeURIComponent(`${pathname}${search}`)}`;
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/mitra/:path*', '/b2b/:path*', '/b2c/:path*', '/admin/:path*', '/desktop/:path*'],
};
