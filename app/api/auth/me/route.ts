import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });
  }
  return NextResponse.json({ ok: true, user });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body) {
    return NextResponse.json({ ok: false, error: 'Payload tidak valid' }, { status: 400 });
  }

  const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : user.name;
  const phone = typeof body.phone === 'string' ? body.phone.trim() : user.phone;
  const organizationName =
    typeof body.organizationName === 'string' && body.organizationName.trim()
      ? body.organizationName.trim()
      : user.organizationName;
  const address = typeof body.address === 'string' ? body.address.trim() : (user.address ?? '');

  try {
    const sql = getDb();
    await sql`
      UPDATE users
      SET name = ${name}, phone = ${phone}, organization_name = ${organizationName}, address = ${address}
      WHERE id = ${user.id}
    `;
    const refreshed = await getSessionUser();
    return NextResponse.json({ ok: true, user: refreshed });
  } catch (error) {
    console.error('Update profil gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memperbarui profil' }, { status: 500 });
  }
}
