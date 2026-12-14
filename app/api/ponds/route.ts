import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapPoolRowToPond } from '@/lib/server/mappers';
import type { PoolRow } from '@/lib/server/pools/registry';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const sql = getDb();
  const rows =
    user.role === 'mitra'
      ? await sql`SELECT * FROM pools WHERE user_id = ${user.id} AND is_active = TRUE ORDER BY created_at ASC`
      : await sql`SELECT * FROM pools WHERE is_active = TRUE ORDER BY created_at ASC`;

  return NextResponse.json({
    ok: true,
    ponds: (rows as PoolRow[]).map(mapPoolRowToPond),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name) {
    return NextResponse.json({ ok: false, error: 'Nama kolam wajib diisi' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [farm] = await sql`SELECT id FROM farms WHERE owner_user_id = ${user.id} LIMIT 1`;
    const farmId = String(body?.farmId || farm?.id || user.farmId || 'FARM-0028');
    const species = String(body?.species || 'Nila');
    const areaM2 = Number(body?.areaM2 ?? 250);
    const depthM = Number(body?.depthM ?? 1.5);
    const initialPopulation = Number(body?.initialPopulation ?? 3000);
    const cycleStage = String(body?.cycleStage || 'Tebar Benih');
    const cycleDay = Number(body?.cycleDay ?? 1);
    const stockedDate = String(body?.stockedDate || new Date().toISOString().slice(0, 10));
    const sourceType =
      body?.sourceType === 'supabase' || body?.sourceType === 'firebase' ? body.sourceType : 'manual';
    const endpointUrl = typeof body?.endpointUrl === 'string' ? body.endpointUrl.trim() : '';
    const targetResource = typeof body?.targetResource === 'string' ? body.targetResource.trim() : '';
    const sourcePoolId = typeof body?.sourcePoolId === 'string' ? body.sourcePoolId.trim() : null;
    const authToken = typeof body?.authToken === 'string' ? body.authToken.trim() : null;

    const [row] = await sql`
      INSERT INTO pools (
        user_id, farm_id, name, location_group, source_type, endpoint_url, target_resource,
        source_pool_id, auth_token, species, area_m2, depth_m, stocked_date,
        initial_population, cycle_day, cycle_stage, image_url, is_active
      )
      VALUES (
        ${user.id}, ${farmId}, ${name}, ${body?.locationGroup || null}, ${sourceType},
        ${endpointUrl}, ${targetResource}, ${sourcePoolId}, ${authToken},
        ${species}, ${areaM2}, ${depthM}, ${stockedDate},
        ${initialPopulation}, ${cycleDay}, ${cycleStage}, ${String(body?.imageUrl || '/images/pond-1.jpg')}, TRUE
      )
      RETURNING *
    `;

    return NextResponse.json({ ok: true, pond: mapPoolRowToPond(row as PoolRow) }, { status: 201 });
  } catch (error) {
    console.error('Tambah kolam gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menambahkan kolam baru (pastikan nama belum dipakai)' }, { status: 500 });
  }
}
