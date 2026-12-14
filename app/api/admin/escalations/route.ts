import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { mapEscalationRow } from '@/lib/server/mappers';
import { getSessionUser, requireRole } from '@/lib/server/session';

export async function GET() {
  const admin = await requireRole(['admin']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const sql = getDb();
  const rows = await sql`SELECT * FROM escalation_tickets ORDER BY created_at DESC`;
  return NextResponse.json({ ok: true, tickets: rows.map(mapEscalationRow) });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  const title = String(body?.title || '').trim();
  const description = String(body?.description || '').trim();
  if (!title || !description) {
    return NextResponse.json({ ok: false, error: 'Judul dan deskripsi kendala wajib diisi' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const existing = await sql`SELECT id FROM escalation_tickets`;
    const maxNum = existing.reduce((max, r) => {
      const m = String(r.id).match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 410);
    const id = `ESC-${maxNum + 1}`;

    const [created] = await sql`
      INSERT INTO escalation_tickets (
        id, order_id, title, category, priority, status, parties, farm_location, description, sla_deadline
      )
      VALUES (
        ${id},
        ${body?.orderId ? String(body.orderId) : null},
        ${title},
        ${String(body?.category || 'Keterlambatan')},
        ${String(body?.priority || 'Sedang')},
        'Terbuka',
        ${String(body?.parties || `${user.organizationName || user.name} (${user.role.toUpperCase()})`)},
        ${String(body?.farmLocation || 'Surabaya / Lamongan')},
        ${description},
        'SLA 2 jam tersisa'
      )
      RETURNING *
    `;

    return NextResponse.json({ ok: true, ticket: mapEscalationRow(created) }, { status: 201 });
  } catch (error) {
    console.error('Buat tiket eskalasi gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal mengirim laporan kendala' }, { status: 500 });
  }
}
