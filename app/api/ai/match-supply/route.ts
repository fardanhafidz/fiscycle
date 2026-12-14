import { NextResponse, type NextRequest } from 'next/server';
import { rankPondsForOrder } from '@/lib/matching';
import { getDb } from '@/lib/server/db';
import { mapFarmRow, mapOrderRow, mapPoolRowToPond } from '@/lib/server/mappers';
import type { PoolRow } from '@/lib/server/pools/registry';
import type { Farm, FishOrder } from '@/lib/types';

interface MatchSupplyRequestBody {
  orderId?: string;
  order?: Partial<FishOrder>;
}

export async function POST(req: NextRequest) {
  let body: MatchSupplyRequestBody = {};
  try {
    body = (await req.json()) as MatchSupplyRequestBody;
  } catch {
    // Allow empty body
  }

  try {
    const sql = getDb();
    const [orderRows, poolRows, farmRows] = await Promise.all([
      sql`SELECT * FROM orders ORDER BY created_at DESC`,
      sql`SELECT * FROM pools WHERE is_active = TRUE ORDER BY created_at ASC`,
      sql`SELECT * FROM farms ORDER BY created_at ASC`,
    ]);

    const orders = orderRows.map((r) => mapOrderRow(r, []));
    const ponds = (poolRows as PoolRow[]).map(mapPoolRowToPond);
    const farms = farmRows.map(mapFarmRow);
    const primaryFarm: Farm = farms[0] ?? {
      id: 'FARM-0028',
      partnerToken: 'FSC-FARM-0028',
      name: 'Tambak Mitra Fiscycle',
      ownerUserId: '',
      city: 'Lamongan',
      province: 'Jawa Timur',
      totalAreaM2: 0,
      sensorLastSyncedText: 'Terhubung',
    };

    let targetOrder: FishOrder | undefined;
    if (body.orderId) {
      targetOrder = orders.find((o) => o.id.toUpperCase() === body.orderId!.toUpperCase());
    }

    if (!targetOrder && body.order) {
      const qty = body.order.quantityKg ?? 300;
      const price = body.order.pricePerKgIdr ?? 32000;
      const subtotal = qty * price;
      targetOrder = {
        id: body.order.id || 'ORD-CUSTOM',
        buyerUserId: body.order.buyerUserId || '',
        buyerName: body.order.buyerName || 'Pembeli B2B',
        buyerChannel: body.order.buyerChannel || 'b2b',
        species: body.order.species || 'Nila',
        sizeGradeLabel: body.order.sizeGradeLabel || '300-400g/ekor',
        quantityKg: qty,
        pricePerKgIdr: price,
        frequency: body.order.frequency || 'Sekali',
        fulfilmentType: body.order.fulfilmentType || 'Antar Kurir Fiscycle',
        deliveryDate: body.order.deliveryDate || new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10),
        deliveryAddress: body.order.deliveryAddress || 'Surabaya',
        subtotalIdr: subtotal,
        shippingIdr: 250000,
        pointsRedeemed: 0,
        discountIdr: 0,
        totalIdr: subtotal + 250000,
        status: body.order.status || 'Menunggu Alokasi',
        allocationIds: [],
        createdAt: new Date().toISOString(),
      };
    }

    if (!targetOrder) {
      targetOrder =
        orders.find((o) => o.status === 'Menunggu Alokasi' && o.buyerChannel === 'b2b') ||
        orders.find((o) => o.buyerChannel === 'b2b') ||
        orders[0];
    }

    if (!targetOrder) {
      return NextResponse.json({
        ok: true,
        mode: 'DETERMINISTIC_FALLBACK',
        orderId: '',
        topMatch: null,
        recommendations: [],
      });
    }

    const rankedSuggestions = rankPondsForOrder(targetOrder, ponds, primaryFarm);

    return NextResponse.json({
      ok: true,
      mode: 'DETERMINISTIC_FALLBACK',
      orderId: targetOrder.id,
      order: {
        id: targetOrder.id,
        buyerName: targetOrder.buyerName,
        species: targetOrder.species,
        sizeGradeLabel: targetOrder.sizeGradeLabel,
        quantityKg: targetOrder.quantityKg,
        deliveryDate: targetOrder.deliveryDate,
      },
      topMatch: rankedSuggestions[0] ?? null,
      recommendations: rankedSuggestions,
    });
  } catch (error) {
    console.error('Match supply gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal menghitung rekomendasi alokasi pasokan' }, { status: 500 });
  }
}
