import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: 'Payload tidak valid' }, { status: 400 });

  try {
    const sql = getDb();
    const [row] = await sql`
      INSERT INTO bsf_photo_samples (
        batch_id, user_id, detected_count, analyzed_count, mean_weight_mg,
        estimated_biomass_kg, mode, recommendations
      )
      VALUES (
        ${body.batchId || null},
        ${user.id},
        ${Number(body.detectedCount ?? 0)},
        ${Number(body.analyzedCount ?? 0)},
        ${Number(body.meanWeightMg ?? 0)},
        ${Number(body.estimatedBiomassKg ?? 0)},
        ${String(body.mode || 'DETERMINISTIC_FALLBACK')},
        ${JSON.stringify(Array.isArray(body.recommendations) ? body.recommendations : [])}::jsonb
      )
      RETURNING *
    `;

    return NextResponse.json({ ok: true, sample: row }, { status: 201 });
  } catch (error) {
    console.error('Simpan sampling foto BSF gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menyimpan hasil sampling' }, { status: 500 });
  }
}
