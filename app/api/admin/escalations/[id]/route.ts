import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { mapEscalationRow } from '@/lib/server/mappers';
import { requireRole } from '@/lib/server/session';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireRole(['admin']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const { id } = await context.params;
  const body = await req.json().catch(() => ({}));
  const resolutionNote = String(body?.resolutionNote || 'Diselesaikan oleh Admin Operasional');
  const nextStatus = String(body?.status || 'Selesai');

  try {
    const sql = getDb();
    const [updated] = await sql`
      UPDATE escalation_tickets
      SET status = ${nextStatus}, resolution_note = ${resolutionNote}, resolved_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    if (!updated) return NextResponse.json({ ok: false, error: 'Tiket tidak ditemukan' }, { status: 404 });

    return NextResponse.json({ ok: true, ticket: mapEscalationRow(updated) });
  } catch (error) {
    console.error('Update tiket eskalasi gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memperbarui tiket eskalasi' }, { status: 500 });
  }
}
