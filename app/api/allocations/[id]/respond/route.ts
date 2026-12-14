import { NextResponse, type NextRequest } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapOfferRow } from '@/lib/server/mappers';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const accept = Boolean(body?.accept);
  const nextStatus = accept ? 'Diterima' : 'Ditolak';
  const nextOrderStatus = accept ? 'Menunggu Panen' : 'Menunggu Alokasi';

  try {
    const sql = getDb();
    const [updated] = await sql`
      UPDATE supply_allocation_offers SET status = ${nextStatus} WHERE id = ${id} RETURNING *
    `;
    if (!updated) return NextResponse.json({ ok: false, error: 'Penawaran tidak ditemukan' }, { status: 404 });

    await sql`UPDATE orders SET status = ${nextOrderStatus} WHERE id = ${updated.order_id}`;

    return NextResponse.json({
      ok: true,
      offer: mapOfferRow(updated),
      orderStatus: nextOrderStatus,
    });
  } catch (error) {
    console.error('Respon alokasi gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memperbarui status penawaran' }, { status: 500 });
  }
}
