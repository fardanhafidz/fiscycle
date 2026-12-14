import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { requireRole } from '@/lib/server/session';
import { mapContributionRow } from '@/lib/server/mappers';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireRole(['admin', 'mitra']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const reason = String(body?.reason || 'Kualitas limbah tidak memenuhi syarat');

  try {
    const sql = getDb();
    const [updated] = await sql`
      UPDATE waste_contributions
      SET status = 'Ditolak', rejection_reason = ${reason}, points_awarded = 0, verified_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    if (!updated) return NextResponse.json({ ok: false, error: 'Setoran tidak ditemukan' }, { status: 404 });

    return NextResponse.json({ ok: true, contribution: mapContributionRow(updated) });
  } catch (error) {
    console.error('Penolakan limbah gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menolak setoran limbah' }, { status: 500 });
  }
}
