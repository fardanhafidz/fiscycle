import { NextResponse, type NextRequest } from 'next/server';
import { listAllPools, listPools } from '@/lib/server/pools/registry';
import { getPoolTelemetry } from '@/lib/server/pools/service';
import { getSessionUser } from '@/lib/server/session';

/** GET /api/pools/telemetry?from=ISO&to=ISO */
export async function GET(req: NextRequest) {
  const range: { from?: string; to?: string } = {};
  for (const key of ['from', 'to'] as const) {
    const value = req.nextUrl.searchParams.get(key);
    if (!value) continue;
    const time = Date.parse(value);
    if (Number.isNaN(time)) {
      return NextResponse.json({ ok: false, error: `Parameter ${key} tidak valid` }, { status: 400 });
    }
    range[key] = new Date(time).toISOString();
  }

  if (!process.env.DATABASE_URL) {
    return NextResponse.json({ ok: false, error: 'DATABASE_URL belum diatur' }, { status: 503 });
  }

  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });
  }

  try {
    const pools = user.role === 'mitra' ? await listPools(user.id) : await listAllPools();
    return NextResponse.json({
      ok: true,
      pools: await Promise.all(pools.map((p) => getPoolTelemetry(p, range))),
    });
  } catch (error) {
    console.error('Gagal membaca registry kolam', error);
    return NextResponse.json({ ok: false, error: 'Database tidak dapat dibaca' }, { status: 500 });
  }
}
