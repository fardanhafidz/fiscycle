import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapBsfBatchRow } from '@/lib/server/mappers';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const sql = getDb();
  const rows = await sql`SELECT * FROM bsf_batches ORDER BY id ASC`;
  return NextResponse.json({ ok: true, batches: rows.map(mapBsfBatchRow) });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const biopondCode = String(body?.biopondCode || '').trim();
  const organicInputTotalKg = Number(body?.organicInputTotalKg ?? 0);

  if (!organicInputTotalKg || organicInputTotalKg <= 0) {
    return NextResponse.json({ ok: false, error: 'Input limbah organik harus lebih dari 0 kg' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const existing = await sql`SELECT id FROM bsf_batches`;
    const maxNum = existing.reduce((max, r) => {
      const m = String(r.id).match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 4);
    const id = `BSF-${String(maxNum + 1).padStart(2, '0')}`;
    const farmId = user.farmId || 'FARM-0028';
    const estYield = Math.round(organicInputTotalKg * 0.3);
    const harvestDate = new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10);

    const [created] = await sql`
      INSERT INTO bsf_batches (
        id, farm_id, name, day_of_cycle, status, organic_input_total_kg,
        estimated_maggot_yield_kg, harvested_maggot_kg, allocated_to_feed_kg,
        media_temp_c, media_humidity_pct, estimated_harvest_date, source_contribution_ids
      )
      VALUES (
        ${id}, ${farmId}, ${`Batch ${biopondCode || id}`}, 1, 'Normal', ${organicInputTotalKg},
        ${estYield}, 0, 0, 29.8, 65.0, ${harvestDate}, '[]'::jsonb
      )
      RETURNING *
    `;

    return NextResponse.json({ ok: true, batch: mapBsfBatchRow(created) }, { status: 201 });
  } catch (error) {
    console.error('Buat batch BSF gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal membuat batch BSF baru' }, { status: 500 });
  }
}
