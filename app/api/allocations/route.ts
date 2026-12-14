import { NextResponse, type NextRequest } from 'next/server';
import { scorePondForOrder } from '@/lib/matching';
import { getDb } from '@/lib/server/db';
import { mapOfferRow, mapOrderRow, mapPoolRowToPond } from '@/lib/server/mappers';
import type { PoolRow } from '@/lib/server/pools/registry';
import { requireRole } from '@/lib/server/session';
import type { AllocationInput, SupplyAllocationOffer } from '@/lib/types';

export async function POST(req: NextRequest) {
  const admin = await requireRole(['admin']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const body = await req.json().catch(() => null);
  const orderId = String(body?.orderId || '').trim();
  const allocations = Array.isArray(body?.allocations) ? (body.allocations as AllocationInput[]) : [];

  if (!orderId || allocations.length === 0) {
    return NextResponse.json({ ok: false, error: 'orderId dan allocations wajib diisi' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [orderRow] = await sql`SELECT * FROM orders WHERE id = ${orderId} LIMIT 1`;
    if (!orderRow) return NextResponse.json({ ok: false, error: 'Pesanan tidak ditemukan' }, { status: 404 });

    const order = mapOrderRow(orderRow, []);
    const parts = order.deliveryAddress.split(',');
    const buyerCity = parts.length > 0 ? parts[parts.length - 1].trim() : 'Surabaya';

    const existingOffers = await sql`SELECT id FROM supply_allocation_offers`;
    let maxNum = existingOffers.reduce((max, r) => {
      const m = String(r.id).match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 31);

    const createdOffers: SupplyAllocationOffer[] = [];
    for (const alloc of allocations) {
      maxNum += 1;
      const offerId = `ALC-${String(maxNum).padStart(4, '0')}`;
      const [poolRow] = await sql`SELECT * FROM pools WHERE id::text = ${alloc.pondId} LIMIT 1`;
      const pond = poolRow ? mapPoolRowToPond(poolRow as PoolRow) : null;
      const aiScore = pond ? scorePondForOrder(pond, order).scorePct : 85;
      const targetHarvestDate =
        pond && pond.harvest.windowStart && pond.harvest.windowStart !== '-'
          ? pond.harvest.windowStart
          : new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10);

      const [inserted] = await sql`
        INSERT INTO supply_allocation_offers (
          id, order_id, buyer_name, buyer_city, species, size_grade_label,
          allocated_kg, price_per_kg_idr, estimated_payout_idr, farm_id,
          pond_id, pond_name, target_harvest_date, ai_match_score_pct, status
        )
        VALUES (
          ${offerId}, ${orderId}, ${order.buyerName}, ${buyerCity}, ${order.species}, ${order.sizeGradeLabel},
          ${alloc.allocatedKg}, ${order.pricePerKgIdr}, ${Math.round(alloc.allocatedKg * order.pricePerKgIdr)},
          ${alloc.farmId || pond?.farmId || 'FARM-0028'},
          ${poolRow ? poolRow.id : null},
          ${pond?.name || 'Kolam Mitra'},
          ${targetHarvestDate},
          ${aiScore},
          'Ditawarkan'
        )
        RETURNING *
      `;
      createdOffers.push(mapOfferRow(inserted));
    }

    await sql`UPDATE orders SET status = 'Dialokasikan' WHERE id = ${orderId}`;

    return NextResponse.json({ ok: true, offers: createdOffers }, { status: 201 });
  } catch (error) {
    console.error('Alokasi pasokan gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menyimpan alokasi pasokan' }, { status: 500 });
  }
}
