import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapContributionRow } from '@/lib/server/mappers';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const sql = getDb();
  const rows =
    user.role === 'b2b' || user.role === 'b2c'
      ? await sql`SELECT * FROM waste_contributions WHERE contributor_user_id = ${user.id} ORDER BY created_at DESC`
      : await sql`SELECT * FROM waste_contributions ORDER BY created_at DESC`;

  return NextResponse.json({ ok: true, contributions: rows.map(mapContributionRow) });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const estimatedKg = Number(body?.estimatedKg ?? 0);
  if (!Number.isFinite(estimatedKg) || estimatedKg <= 0) {
    return NextResponse.json({ ok: false, error: 'Berat limbah minimal 1 kg' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const existing = await sql`SELECT id FROM waste_contributions`;
    const maxNum = existing.reduce((max, r) => {
      const m = String(r.id).match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 45);
    const id = `IN-${String(maxNum + 1).padStart(4, '0')}`;

    const contributorName = String(body?.contributorName || user.organizationName || user.name);
    const contributorRole =
      body?.contributorRole === 'b2b' || body?.contributorRole === 'b2c' || body?.contributorRole === 'mitra'
        ? body.contributorRole
        : user.role === 'b2b' || user.role === 'b2c'
        ? user.role
        : 'mitra';
    const category = String(body?.category || 'sisa_dapur');
    const categoryLabel = String(body?.categoryLabel || 'Sisa Dapur & Restoran');
    const pickupDate = String(body?.pickupDate || new Date().toISOString().slice(0, 10));
    const pickupSlot = String(body?.pickupSlot || '08:00 - 10:00 WIB');
    const pickupAddress = String(body?.pickupAddress || user.address || 'Surabaya');
    const photoUrl = typeof body?.photoUrl === 'string' ? body.photoUrl : null;

    const [created] = await sql`
      INSERT INTO waste_contributions (
        id, contributor_user_id, contributor_name, contributor_role, category, category_label,
        estimated_kg, pickup_date, pickup_slot, pickup_address, photo_url, status, points_awarded
      )
      VALUES (
        ${id}, ${user.id}, ${contributorName}, ${contributorRole}, ${category}, ${categoryLabel},
        ${estimatedKg}, ${pickupDate}, ${pickupSlot}, ${pickupAddress}, ${photoUrl}, 'Menunggu Verifikasi', 0
      )
      RETURNING *
    `;

    return NextResponse.json({ ok: true, contribution: mapContributionRow(created) }, { status: 201 });
  } catch (error) {
    console.error('Submit limbah gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal mencatat setoran limbah' }, { status: 500 });
  }
}
