import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { mapLeadRow } from '@/lib/server/mappers';

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const ownerName = typeof body?.ownerName === 'string' ? body.ownerName.trim() : '';
  const farmName = typeof body?.farmName === 'string' ? body.farmName.trim() : '';
  const city = typeof body?.city === 'string' ? body.city.trim() : '';
  const province = typeof body?.province === 'string' ? body.province.trim() : 'Jawa Timur';
  const phone = typeof body?.phone === 'string' ? body.phone.trim() : '';
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  const areaM2 = Number(body?.areaM2 ?? 1000);
  const pondCount = Number(body?.pondCount ?? 2);
  const primarySpecies = typeof body?.primarySpecies === 'string' ? body.primarySpecies : 'Nila';

  if (!ownerName || !farmName || !phone) {
    return NextResponse.json(
      { ok: false, error: 'Nama pemilik, nama tambak, dan nomor WhatsApp wajib diisi' },
      { status: 400 }
    );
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

    const [inserted] = await sql`
      INSERT INTO leads (
        id, owner_name, farm_name, city, province, phone, email,
        area_m2, pond_count, primary_species, stage, pic_name,
        next_follow_up_date, notes
      )
      VALUES (
        ${id}, ${ownerName}, ${farmName}, ${city}, ${province}, ${phone}, ${email},
        ${areaM2}, ${pondCount}, ${primarySpecies}, 'lead_baru', 'Tim Kemitraan Fiscycle',
        ${`${tomorrow} 10:00 WIB`}, ${JSON.stringify(['Pengajuan via formulir calon mitra Fiscycle'])}::jsonb
      )
      RETURNING *
    `;

    return NextResponse.json({ ok: true, lead: mapLeadRow(inserted) }, { status: 201 });
  } catch (error) {
    console.error('Pengajuan mitra gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menyimpan pengajuan mitra' }, { status: 500 });
  }
}
