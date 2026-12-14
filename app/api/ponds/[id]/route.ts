import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapPoolRowToPond } from '@/lib/server/mappers';
import type { PoolRow } from '@/lib/server/pools/registry';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: 'Payload tidak valid' }, { status: 400 });

  try {
    const sql = getDb();
    const [existing] = await sql`SELECT * FROM pools WHERE id::text = ${id} LIMIT 1`;
    if (!existing) {
      return NextResponse.json({ ok: false, error: 'Kolam tidak ditemukan' }, { status: 404 });
    }
    if (user.role === 'mitra' && String(existing.user_id) !== user.id) {
      return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });
    }

    if (body.resolveAlert) {
      await sql`
        UPDATE ai_insights
        SET resolved = TRUE, resolved_at = NOW()
        WHERE pond_id::text = ${id} AND resolved = FALSE
      `;
      await sql`
        UPDATE farm_tasks
        SET completed = TRUE
        WHERE pond_id::text = ${id} AND category = 'Kualitas Air'
      `;
    }

    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim() : existing.name;
    const species = typeof body.species === 'string' ? body.species : existing.species;
    const areaM2 = body.areaM2 !== undefined ? Number(body.areaM2) : existing.area_m2;
    const depthM = body.depthM !== undefined ? Number(body.depthM) : existing.depth_m;
    const cycleDay = body.cycleDay !== undefined ? Number(body.cycleDay) : existing.cycle_day;
    const cycleStage = typeof body.cycleStage === 'string' ? body.cycleStage : existing.cycle_stage;
    const initialPopulation =
      body.initialPopulation !== undefined ? Number(body.initialPopulation) : existing.initial_population;
    const dailyFeedTargetKg =
      body.dailyFeedTargetKg !== undefined ? Number(body.dailyFeedTargetKg) : existing.daily_feed_target_kg;
    const readinessStatus =
      typeof body.readinessStatus === 'string' ? body.readinessStatus : existing.readiness_status;
    const estimatedBiomassKg =
      body.estimatedBiomassKg !== undefined ? Number(body.estimatedBiomassKg) : existing.estimated_biomass_kg;

    const [updated] = await sql`
      UPDATE pools
      SET
        name = ${name},
        species = ${species},
        area_m2 = ${areaM2},
        depth_m = ${depthM},
        cycle_day = ${cycleDay},
        cycle_stage = ${cycleStage},
        initial_population = ${initialPopulation},
        daily_feed_target_kg = ${dailyFeedTargetKg},
        readiness_status = ${readinessStatus},
        estimated_biomass_kg = ${estimatedBiomassKg}
      WHERE id::text = ${id}
      RETURNING *
    `;

    return NextResponse.json({ ok: true, pond: mapPoolRowToPond(updated as PoolRow) });
  } catch (error) {
    console.error('Update kolam gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memperbarui kolam' }, { status: 500 });
  }
}
