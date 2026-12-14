import { randomInt } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { PARTNER_TOKEN_REGEX } from '@/lib/constants';
import { getDb } from '@/lib/server/db';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const token = typeof body?.token === 'string' ? body.token.trim().toUpperCase() : '';
  const contact = typeof body?.contact === 'string' ? body.contact.trim() : '';

  if (!PARTNER_TOKEN_REGEX.test(token)) {
    return NextResponse.json(
      { ok: false, error: 'Format token tidak valid. Gunakan format FSC-FARM-XXXX' },
      { status: 400 }
    );
  }
  if (contact.length < 8) {
    return NextResponse.json(
      { ok: false, error: 'Nomor WhatsApp atau email terdaftar wajib diisi' },
      { status: 400 }
    );
  }

  try {
    const sql = getDb();
    const [lead] = await sql`
      SELECT id, farm_name, owner_name, phone, email
      FROM leads
      WHERE issued_partner_token = ${token}
      LIMIT 1
    `;
    const [farm] = await sql`
      SELECT id, name, partner_token
      FROM farms
      WHERE partner_token = ${token}
      LIMIT 1
    `;

    if (!lead && !farm) {
      return NextResponse.json(
        { ok: false, error: 'Token mitra tidak terdaftar atau belum diterbitkan oleh Admin Fiscycle.' },
        { status: 404 }
      );
    }

    const code = String(randomInt(100000, 999999));
    const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

    await sql`
      INSERT INTO mitra_otp_codes (token, contact, code, expires_at)
      VALUES (${token}, ${contact}, ${code}, ${expiresAt})
    `;

    // Note: in production without SMS/WA gateway configured, return delivery channel metadata
    // and only expose verification hint when FISCYCLE_EXPOSE_DEV_OTP=true
    const exposeOtp = process.env.FISCYCLE_EXPOSE_DEV_OTP === 'true';

    return NextResponse.json({
      ok: true,
      token,
      farmName: String(farm?.name || lead?.farm_name || 'Mitra Tambak'),
      contact,
      expiresAt,
      ...(exposeOtp ? { verificationCode: code } : {}),
    });
  } catch (error) {
    console.error('Validasi token mitra gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memvalidasi token mitra' }, { status: 500 });
  }
}
