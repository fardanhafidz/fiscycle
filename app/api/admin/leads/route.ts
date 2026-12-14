import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { mapLeadRow } from '@/lib/server/mappers';
import { requireRole } from '@/lib/server/session';

export async function GET() {
  const admin = await requireRole(['admin']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const sql = getDb();
  const rows = await sql`SELECT * FROM leads ORDER BY created_at DESC`;
  return NextResponse.json({ ok: true, leads: rows.map(mapLeadRow) });
}

export async function POST(req: NextRequest) {
  const admin = await requireRole(['admin']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const body = await req.json().catch(() => null);
  const ownerName = String(body?.ownerName || '').trim();
  const farmName = String(body?.farmName || '').trim();
  if (!ownerName || !farmName) {
    return NextResponse.json({ ok: false, error: 'Nama pemilik dan nama tambak wajib diisi' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const existing = await sql`SELECT id FROM leads`;
    const maxNum = existing.reduce((max, r) => {
      const m = String(r.id).match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 124);
    const id = `LEAD-${String(maxNum + 1).padStart(4, '0')}`;
    const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);

    const [created] = await sql`
      INSERT INTO leads (
        id, owner_name, farm_name, city, province, phone, email,
        area_m2, pond_count, primary_species, stage, pic_name,
        next_follow_up_date, notes
      )
      VALUES (
        ${id}, ${ownerName}, ${farmName}, ${String(body?.city || 'Lamongan')},
        ${String(body?.province || 'Jawa Timur')}, ${String(body?.phone || '')},
        ${String(body?.email || '')}, ${Number(body?.areaM2 ?? 1500)},
        ${Number(body?.pondCount ?? 3)}, ${String(body?.primarySpecies || 'Nila')},
        'lead_baru', ${admin.name}, ${`${tomorrow} 10:00 WIB`},
        ${JSON.stringify(['Ditambahkan melalui Admin CRM']) }::jsonb
      )
      RETURNING *
    `;

    return NextResponse.json({ ok: true, lead: mapLeadRow(created) }, { status: 201 });
  } catch (error) {
    console.error('Tambah lead gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menambah prospek mitra' }, { status: 500 });
  }
}
