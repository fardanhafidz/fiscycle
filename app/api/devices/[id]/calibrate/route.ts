import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapDeviceRow } from '@/lib/server/mappers';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const { id } = await context.params;
  try {
    const sql = getDb();
    const [updated] = await sql`
      UPDATE iot_devices
      SET status = 'Online', last_calibrated_at = NOW(), last_ping_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    if (!updated) return NextResponse.json({ ok: false, error: 'Perangkat tidak ditemukan' }, { status: 404 });

    return NextResponse.json({ ok: true, device: mapDeviceRow(updated) });
  } catch (error) {
    console.error('Kalibrasi perangkat gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal mengkalibrasi perangkat' }, { status: 500 });
  }
}
