import { NextResponse, type NextRequest } from 'next/server';
import { getDb, toNum } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapBsfAllocationRow } from '@/lib/server/mappers';

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const batchId = String(body?.batchId || '').trim();
  const pondId = String(body?.pondId || '').trim();
  const maggotKg = Number(body?.maggotKg ?? 0);

  if (!batchId || !pondId || !Number.isFinite(maggotKg) || maggotKg <= 0) {
    return NextResponse.json({ ok: false, error: 'Parameter alokasi pakan BSF tidak valid' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [batch] = await sql`SELECT * FROM bsf_batches WHERE id = ${batchId} LIMIT 1`;
    const [pond] = await sql`SELECT id, name, bsf_maggot_share_pct FROM pools WHERE id::text = ${pondId} LIMIT 1`;

    if (!batch || !pond) {
      return NextResponse.json({ ok: false, error: 'Batch BSF atau kolam tidak ditemukan' }, { status: 404 });
    }

    const available = toNum(batch.harvested_maggot_kg, 0) - toNum(batch.allocated_to_feed_kg, 0);
    if (maggotKg > available) {
      return NextResponse.json({ ok: false, error: `Stok maggot tidak mencukupi (tersisa ${available} kg)` }, { status: 400 });
    }

    const existingAllocs = await sql`SELECT id FROM bsf_feed_allocations`;
    const maxNum = existingAllocs.reduce((max, r) => {
      const m = String(r.id).match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 1);
    const allocId = `BFA-${String(maxNum + 1).padStart(4, '0')}`;

    const [created] = await sql`
      INSERT INTO bsf_feed_allocations (id, batch_id, pond_id, pond_name, maggot_kg)
      VALUES (${allocId}, ${batchId}, ${pond.id}, ${pond.name}, ${maggotKg})
      RETURNING *
    `;

    await sql`
      UPDATE bsf_batches
      SET allocated_to_feed_kg = allocated_to_feed_kg + ${maggotKg}
      WHERE id = ${batchId}
    `;

    const nextShare = Math.min(100, toNum(pond.bsf_maggot_share_pct, 25) + 10);
    await sql`UPDATE pools SET bsf_maggot_share_pct = ${nextShare} WHERE id = ${pond.id}`;

    return NextResponse.json({ ok: true, allocation: mapBsfAllocationRow(created) }, { status: 201 });
  } catch (error) {
    console.error('Alokasi BSF gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal mengalokasikan pakan maggot' }, { status: 500 });
  }
}
