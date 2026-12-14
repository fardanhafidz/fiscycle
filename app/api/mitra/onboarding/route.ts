import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const sql = getDb();
  const [state] = await sql`SELECT * FROM mitra_onboarding_state WHERE user_id = ${user.id} LIMIT 1`;
  return NextResponse.json({ ok: true, state: state ?? null });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: 'Payload tidak valid' }, { status: 400 });

  const sql = getDb();

  try {
    if (body.step === 'business' && body.business) {
      const b = body.business;
      const farmId = user.farmId || `FARM-${user.id.slice(0, 4).toUpperCase()}`;
      const farmName = String(b.farmName || user.organizationName || 'Tambak Mitra').trim();
      const city = String(b.city || '').trim();
      const province = String(b.province || 'Jawa Timur').trim();
      const areaM2 = Number(b.totalAreaM2 ?? 1000);

      await sql`
        INSERT INTO farms (id, owner_user_id, partner_token, name, city, province, total_area_m2)
        VALUES (${farmId}, ${user.id}, ${b.partnerToken || null}, ${farmName}, ${city}, ${province}, ${areaM2})
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          city = EXCLUDED.city,
          province = EXCLUDED.province,
          total_area_m2 = EXCLUDED.total_area_m2
      `;
      await sql`
        UPDATE users SET organization_name = ${farmName}, address = ${String(b.address || '')}
        WHERE id = ${user.id}
      `;
      await sql`
        INSERT INTO mitra_onboarding_state (user_id, business_data, updated_at)
        VALUES (${user.id}, ${JSON.stringify(b)}::jsonb, NOW())
        ON CONFLICT (user_id) DO UPDATE SET
          business_data = EXCLUDED.business_data,
          updated_at = NOW()
      `;
      return NextResponse.json({ ok: true, farmId });
    }

    if (body.step === 'ponds' && Array.isArray(body.ponds)) {
      const [farmRow] = await sql`SELECT id FROM farms WHERE owner_user_id = ${user.id} LIMIT 1`;
      const farmId = farmRow?.id ?? user.farmId ?? null;
      for (const p of body.ponds) {
        const name = String(p.name || '').trim();
        if (!name) continue;
        await sql`
          INSERT INTO pools (
            user_id, farm_id, name, source_type, endpoint_url, target_resource,
            species, area_m2, depth_m, initial_population, cycle_stage, is_active
          )
          VALUES (
            ${user.id}, ${farmId}, ${name}, 'manual', '', '',
            ${String(p.species || 'Nila')}, ${Number(p.areaM2 ?? 200)}, ${Number(p.depthM ?? 1.5)},
            ${Number(p.initialPopulation ?? 3000)}, 'Persiapan', TRUE
          )
          ON CONFLICT (user_id, name) DO UPDATE SET
            species = EXCLUDED.species,
            area_m2 = EXCLUDED.area_m2,
            depth_m = EXCLUDED.depth_m,
            initial_population = EXCLUDED.initial_population
        `;
      }
      return NextResponse.json({ ok: true });
    }

    if (body.step === 'installation' && body.schedule) {
      await sql`
        INSERT INTO mitra_onboarding_state (user_id, installation_schedule, installation_stage, updated_at)
        VALUES (${user.id}, ${JSON.stringify(body.schedule)}::jsonb, 'scheduled', NOW())
        ON CONFLICT (user_id) DO UPDATE SET
          installation_schedule = EXCLUDED.installation_schedule,
          installation_stage = 'scheduled',
          updated_at = NOW()
      `;
      return NextResponse.json({ ok: true });
    }

    if (body.step === 'activate') {
      await sql`
        UPDATE users
        SET partner_token_verified = TRUE, onboarding_completed = TRUE
        WHERE id = ${user.id}
      `;
      await sql`
        INSERT INTO mitra_onboarding_state (user_id, installation_stage, updated_at)
        VALUES (${user.id}, 'completed', NOW())
        ON CONFLICT (user_id) DO UPDATE SET installation_stage = 'completed', updated_at = NOW()
      `;
      return NextResponse.json({ ok: true, onboardingCompleted: true });
    }

    return NextResponse.json({ ok: false, error: 'Step onboarding tidak dikenali' }, { status: 400 });
  } catch (error) {
    console.error('Simpan onboarding mitra gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menyimpan progres onboarding' }, { status: 500 });
  }
}
