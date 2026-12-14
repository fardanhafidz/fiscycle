import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { hashPassword } from '@/lib/server/password';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const newPassword = typeof body?.newPassword === 'string' ? body.newPassword : '';

  if (!email) {
    return NextResponse.json({ ok: false, error: 'Email akun wajib diisi' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [user] = await sql`SELECT id, email FROM users WHERE lower(email) = ${email} LIMIT 1`;
    if (!user) {
      return NextResponse.json(
        { ok: false, error: 'Akun dengan email tersebut tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (newPassword) {
      if (newPassword.length < 8) {
        return NextResponse.json(
          { ok: false, error: 'Password baru minimal 8 karakter.' },
          { status: 400 }
        );
      }
      const hash = hashPassword(newPassword);
      await sql`UPDATE users SET password_hash = ${hash} WHERE id = ${user.id}`;
      return NextResponse.json({
        ok: true,
        message: 'Password berhasil diperbarui. Silakan masuk dengan password baru Anda.',
      });
    }

    return NextResponse.json({
      ok: true,
      emailFound: true,
      message: 'Email terverifikasi. Masukkan password baru minimal 8 karakter.',
    });
  } catch (error) {
    console.error('Forgot password gagal', error);
    return NextResponse.json({ ok: false, error: 'Layanan sedang tidak tersedia' }, { status: 500 });
  }
}
