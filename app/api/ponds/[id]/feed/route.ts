import { NextResponse, type NextRequest } from 'next/server';
import { getDb, toNum } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const feedKg = Number(body?.feedKg ?? 0);
  const feedType = typeof body?.feedType === 'string' ? body.feedType : 'Campuran Pelet + BSF';
  const notes = typeof body?.notes === 'string' ? body.notes : null;

  if (!Number.isFinite(feedKg) || feedKg <= 0) {
    return NextResponse.json({ ok: false, error: 'Jumlah pakan harus lebih dari 0 kg' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [pool] = await sql`SELECT id, user_id, realized_feed_today_kg FROM pools WHERE id::text = ${id} LIMIT 1`;
    if (!pool) return NextResponse.json({ ok: false, error: 'Kolam tidak ditemukan' }, { status: 404 });

    await sql`
      INSERT INTO feed_logs (pond_id, user_id, feed_kg, feed_type, notes)
      VALUES (${pool.id}, ${user.id}, ${feedKg}, ${feedType}, ${notes})
    `;

    const nextFeedKg = Math.round((toNum(pool.realized_feed_today_kg, 0) + feedKg) * 10) / 10;
    await sql`UPDATE pools SET realized_feed_today_kg = ${nextFeedKg} WHERE id = ${pool.id}`;

    return NextResponse.json({ ok: true, pondId: String(pool.id), realizedTodayKg: nextFeedKg });
  } catch (error) {
    console.error('Catat pakan gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal mencatat pemberian pakan' }, { status: 500 });
  }
}
