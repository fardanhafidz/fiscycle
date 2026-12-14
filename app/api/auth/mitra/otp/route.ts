import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === 'string' ? body.token.trim().toUpperCase() : '';
  const code = typeof body?.code === 'string' ? body.code.trim() : '';

  if (!/^\d{6}$/.test(code)) {
    return NextResponse.json({ ok: false, error: 'Kode verifikasi harus 6 digit angka' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const rows = token
      ? await sql`
          SELECT * FROM mitra_otp_codes
          WHERE token = ${token} AND code = ${code} AND used = FALSE AND expires_at > NOW()
          ORDER BY created_at DESC LIMIT 1
        `
      : await sql`
          SELECT * FROM mitra_otp_codes
          WHERE code = ${code} AND used = FALSE AND expires_at > NOW()
          ORDER BY created_at DESC LIMIT 1
        `;

    const otpRow = rows[0];
    if (!otpRow) {
      return NextResponse.json(
        { ok: false, error: 'Kode OTP salah atau sudah kedaluwarsa. Silakan minta ulang kode.' },
        { status: 401 }
      );
    }

    await sql`UPDATE mitra_otp_codes SET used = TRUE WHERE id = ${otpRow.id}`;

    const sessionUser = await getSessionUser();
    if (sessionUser) {
      await sql`UPDATE users SET partner_token_verified = TRUE WHERE id = ${sessionUser.id}`;
    }

    return NextResponse.json({
      ok: true,
      verified: true,
      token: String(otpRow.token),
    });
  } catch (error) {
    console.error('Verifikasi OTP mitra gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memverifikasi kode OTP' }, { status: 500 });
  }
}
