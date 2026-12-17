import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { verifyPassword } from '@/lib/server/password';
import { createSession, getAvatarInitials, VALID_ROLES } from '@/lib/server/session';
import { isSeededDemoAccount } from '@/lib/seededAccount';
import type { Role } from '@/lib/types';

export async function POST(req: NextRequest) {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ ok: false, error: 'DATABASE_URL belum diatur' }, { status: 503 });
  }

  const body = await req.json().catch(() => null);
  const identifier = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!identifier || !password) {
    return NextResponse.json({ ok: false, error: 'Email/nomor HP dan password wajib diisi' }, { status: 400 });
  }

  const digits = identifier.replace(/[^0-9]/g, '');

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
        u.password_hash,
        (SELECT f.id FROM farms f WHERE f.owner_user_id = u.id ORDER BY f.created_at ASC LIMIT 1) AS farm_id,
        (SELECT w.id FROM wallets w WHERE w.user_id = u.id LIMIT 1) AS wallet_id
      FROM users u
      WHERE lower(u.email) = ${identifier}
         OR (${digits.length >= 8} AND regexp_replace(coalesce(u.phone, ''), '[^0-9]', '', 'g') = ${digits})
      LIMIT 1
    `;

    if (!row?.password_hash || !verifyPassword(password, String(row.password_hash))) {
      return NextResponse.json({ ok: false, error: 'Email/HP atau password salah' }, { status: 401 });
    }

    const role: Role = VALID_ROLES.has(row.role as Role) ? (row.role as Role) : 'mitra';
    const displayName = String(row.name || row.email);

    await createSession(String(row.id));

    return NextResponse.json({
      ok: true,
      user: {
        id: String(row.id),
        email: String(row.email),
        name: displayName,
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
      },
    });
  } catch (error) {
    console.error('Login gagal', error);
    return NextResponse.json({ ok: false, error: 'Login sedang tidak tersedia' }, { status: 500 });
  }
}
