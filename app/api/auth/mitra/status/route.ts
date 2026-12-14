import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { mapLeadRow } from '@/lib/server/mappers';

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q')?.trim() || '';
  try {
    const sql = getDb();
    const rows = query
      ? await sql`
          SELECT * FROM leads
          WHERE id = ${query}
             OR lower(email) = ${query.toLowerCase()}
             OR phone = ${query}
             OR issued_partner_token = ${query.toUpperCase()}
          ORDER BY created_at DESC LIMIT 1
        `
      : await sql`SELECT * FROM leads ORDER BY created_at DESC LIMIT 1`;

    if (!rows.length) {
      return NextResponse.json({ ok: false, error: 'Pengajuan tidak ditemukan' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, lead: mapLeadRow(rows[0]) });
  } catch (error) {
    console.error('Cek status pengajuan gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal membaca status pengajuan' }, { status: 500 });
  }
}
