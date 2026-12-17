import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { Role, User } from '@/lib/types';
import { isSeededDemoAccount } from '@/lib/seededAccount';
import { getDb } from './db';

const COOKIE = 'fiscycle_session';
const MAX_AGE_S = 7 * 24 * 3600;

export const VALID_ROLES = new Set<Role>(['mitra', 'b2b', 'b2c', 'admin']);

function sign(payload: string): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET belum diatur (minimal 32 karakter)');
  }
  return createHmac('sha256', secret).update(payload).digest('base64url');
}

export function getAvatarInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'FC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export async function createSession(userId: string): Promise<void> {
  const payload = `${userId}.${Math.floor(Date.now() / 1000) + MAX_AGE_S}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_S,
  });
}

export async function destroySession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

export async function getCurrentUserId(): Promise<string | null> {
  try {
    const raw = (await cookies()).get(COOKIE)?.value;
    if (!raw) return null;
    const [userId, expires, signature] = raw.split('.');
    if (!userId || !expires || !signature) return null;
    const expected = Buffer.from(sign(`${userId}.${expires}`));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    return Number(expires) > Date.now() / 1000 ? userId : null;
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<User | null> {
  const userId = await getCurrentUserId();
  if (!userId) return null;

  try {
    const sql = getDb();
    const [row] = await sql`
      SELECT
        u.id,
        u.email,
        u.name,
        u.role,
        u.phone,
        u.organization_name,
        u.address,
        u.partner_token_verified,
        u.onboarding_completed,
        (SELECT f.id FROM farms f WHERE f.owner_user_id = u.id ORDER BY f.created_at ASC LIMIT 1) AS farm_id,
        (SELECT w.id FROM wallets w WHERE w.user_id = u.id LIMIT 1) AS wallet_id
      FROM users u
      WHERE u.id = ${userId}
      LIMIT 1
    `;
    if (!row) return null;

    const role: Role = VALID_ROLES.has(row.role as Role) ? (row.role as Role) : 'mitra';
    const displayName = String(row.name || row.email);

    return {
      id: String(row.id),
      name: displayName,
      email: String(row.email),
      phone: String(row.phone || ''),
      address: row.address ? String(row.address) : undefined,
      role,
      organizationName: String(row.organization_name || displayName),
      avatarInitials: getAvatarInitials(displayName),
      ...(row.farm_id ? { farmId: String(row.farm_id) } : {}),
      ...(row.wallet_id ? { walletId: String(row.wallet_id) } : {}),
      partnerTokenVerified: Boolean(row.partner_token_verified),
      onboardingCompleted: Boolean(row.onboarding_completed),
      serverAccount: true,
      isSeededAccount: isSeededDemoAccount({
        id: String(row.id),
        email: String(row.email),
      }),
    };
  } catch (error) {
    console.error('Gagal membaca sesi pengguna:', error);
    return null;
  }
}

export async function requireRole(allowed: Role[]): Promise<User | null> {
  const user = await getSessionUser();
  if (!user) return null;
  if (!allowed.includes(user.role)) return null;
  return user;
}
