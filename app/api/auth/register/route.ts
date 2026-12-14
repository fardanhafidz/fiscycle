import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { hashPassword } from '@/lib/server/password';
import { createSession, getSessionUser, VALID_ROLES } from '@/lib/server/session';
import type { Role } from '@/lib/types';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const organizationName =
    typeof body?.organizationName === 'string' && body.organizationName.trim()
      ? body.organizationName.trim()
      : name;
  const role: Role =
    typeof body?.role === 'string' && VALID_ROLES.has(body.role as Role) && body.role !== 'admin'
      ? (body.role as Role)
      : 'b2c';

  if (!name || !email || password.length < 8) {
    return NextResponse.json(
      { ok: false, error: 'Nama, email valid, dan password minimal 8 karakter wajib diisi' },
      { status: 400 }
    );
  }

  try {
    const sql = getDb();
    const [existing] = await sql`SELECT id FROM users WHERE lower(email) = ${email} LIMIT 1`;
    if (existing) {
      return NextResponse.json(
        { ok: false, error: 'Email sudah terdaftar. Silakan masuk dengan akun Anda.' },
        { status: 409 }
      );
    }

    const passwordHash = hashPassword(password);
    const onboardingCompleted = role !== 'mitra';

    const [created] = await sql`
      INSERT INTO users (
        email, name, role, password_hash, phone, organization_name,
        partner_token_verified, onboarding_completed
      )
      VALUES (
        ${email}, ${name}, ${role}, ${passwordHash}, ${phone}, ${organizationName},
        FALSE, ${onboardingCompleted}
      )
      RETURNING id
    `;

    const userId = String(created.id);

    if (role === 'b2b' || role === 'b2c') {
      const suffix = userId.slice(0, 4).toUpperCase();
      const walletId = `WAL-${suffix}`;
      await sql`
        INSERT INTO wallets (id, user_id, owner_name, balance_points, lifetime_earned_points, lifetime_redeemed_points, total_waste_contributed_kg, qr_code_payload)
        VALUES (${walletId}, ${userId}, ${organizationName}, 0, 0, 0, 0, ${`FISCYCLE:${walletId}`})
        ON CONFLICT (user_id) DO NOTHING
      `;
    }

    await createSession(userId);
    const user = await getSessionUser();

    return NextResponse.json({ ok: true, user }, { status: 201 });
  } catch (error) {
    console.error('Registrasi gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal mendaftarkan akun' }, { status: 500 });
  }
}
