import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapTaskRow } from '@/lib/server/mappers';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));

  try {
    const sql = getDb();
    const [existing] = await sql`SELECT * FROM farm_tasks WHERE id = ${id} LIMIT 1`;
    if (!existing) return NextResponse.json({ ok: false, error: 'Tugas tidak ditemukan' }, { status: 404 });

    const nextCompleted =
      typeof body?.completed === 'boolean' ? body.completed : !Boolean(existing.completed);

    const [updated] = await sql`
      UPDATE farm_tasks SET completed = ${nextCompleted} WHERE id = ${id} RETURNING *
    `;

    return NextResponse.json({ ok: true, task: mapTaskRow(updated) });
  } catch (error) {
    console.error('Toggle tugas gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memperbarui status tugas' }, { status: 500 });
  }
}
