import { NextResponse, type NextRequest } from 'next/server';
import {
  B2B_PRICE_PER_KG,
  B2B_SHIPPING_IDR,
  B2C_SHIPPING_IDR,
  POINT_VALUE_IDR,
} from '@/lib/constants';
import { computeCheckoutTotals } from '@/lib/pricing';
import { getDb, toNum } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import { mapOrderRow } from '@/lib/server/mappers';
import type { B2CFulfilment, FishSpecies } from '@/lib/types';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const sql = getDb();
  const rows =
    user.role === 'b2b' || user.role === 'b2c'
      ? await sql`SELECT * FROM orders WHERE buyer_user_id = ${user.id} ORDER BY created_at DESC`
      : await sql`SELECT * FROM orders ORDER BY created_at DESC`;

  const offers = await sql`SELECT id, order_id FROM supply_allocation_offers`;
  const byOrder = new Map<string, string[]>();
  for (const o of offers) {
    const oid = String(o.order_id);
    const list = byOrder.get(oid) ?? [];
    list.push(String(o.id));
    byOrder.set(oid, list);
  }

  return NextResponse.json({
    ok: true,
    orders: rows.map((r) => mapOrderRow(r, byOrder.get(String(r.id)) ?? [])),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ ok: false, error: 'Payload tidak valid' }, { status: 400 });

  const channel: 'b2b' | 'b2c' =
    body.buyerChannel === 'b2c' || user.role === 'b2c' ? 'b2c' : 'b2b';

  try {
    const sql = getDb();
    const [wallet] = await sql`SELECT * FROM wallets WHERE user_id = ${user.id} LIMIT 1`;
    const balancePoints = wallet ? toNum(wallet.balance_points, 0) : 0;

    const redeem = Boolean(body.redeemPoints);
    const species = (String(body.species || 'Nila') as FishSpecies);
    const quantityKg = Number(body.quantityKg ?? 0);

    if (!Number.isFinite(quantityKg) || quantityKg <= 0) {
      return NextResponse.json({ ok: false, error: 'Kuantitas pesanan harus lebih dari 0 kg' }, { status: 400 });
    }

    const pricePerKgIdr = Number(body.pricePerKgIdr ?? B2B_PRICE_PER_KG[species] ?? 32000);
    const fulfilmentType = String(
      body.fulfilmentType || (channel === 'b2b' ? 'Antar Kurir Fiscycle' : 'Antar + Jemput Sampah')
    );

    const shippingIdr =
      channel === 'b2b'
        ? B2B_SHIPPING_IDR
        : B2C_SHIPPING_IDR[(fulfilmentType as B2CFulfilment)] ?? 10000;

    const subtotal =
      typeof body.subtotalIdr === 'number' && body.subtotalIdr > 0
        ? body.subtotalIdr
        : Math.round(quantityKg * pricePerKgIdr);

    const totals = computeCheckoutTotals({
      subtotalIdr: subtotal,
      shippingIdr,
      balancePoints,
      redeem,
    });

    const existing = await sql`SELECT id FROM orders`;
    const maxNum = existing.reduce((max, r) => {
      const m = String(r.id).match(/\d+/);
      return m ? Math.max(max, Number(m[0])) : max;
    }, 244);
    const orderId = `ORD-${String(maxNum + 1).padStart(4, '0')}`;

    const defaultDate = new Date(Date.now() + (channel === 'b2b' ? 3 : 1) * 86400_000)
      .toISOString()
      .slice(0, 10);
    const deliveryDate = String(body.deliveryDate || defaultDate);
    const deliveryAddress = String(
      body.deliveryAddress ||
        (fulfilmentType === 'Ambil di Depot' ? 'Depot Fiscycle Surabaya' : user.address || 'Surabaya')
    );
    const sizeGradeLabel = String(body.sizeGradeLabel || '300-400g/ekor');
    const frequency = String(body.frequency || 'Sekali');
    const initialStatus = channel === 'b2c' ? 'Dialokasikan' : 'Menunggu Alokasi';

    const [created] = await sql`
      INSERT INTO orders (
        id, buyer_user_id, buyer_name, buyer_channel, species, size_grade_label,
        quantity_kg, price_per_kg_idr, frequency, fulfilment_type, delivery_date,
        delivery_address, subtotal_idr, shipping_idr, points_redeemed, discount_idr, total_idr, status
      )
      VALUES (
        ${orderId}, ${user.id}, ${user.organizationName || user.name}, ${channel}, ${species}, ${sizeGradeLabel},
        ${quantityKg}, ${Math.round(subtotal / quantityKg)}, ${frequency}, ${fulfilmentType}, ${deliveryDate},
        ${deliveryAddress}, ${totals.subtotalIdr}, ${totals.shippingIdr}, ${totals.redeemablePoints},
        ${totals.discountIdr}, ${totals.totalIdr}, ${initialStatus}
      )
      RETURNING *
    `;

    // Deduct redeemed points atomically if used
    if (wallet && totals.redeemablePoints > 0) {
      const allTxs = await sql`SELECT id FROM point_transactions`;
      const maxTx = allTxs.reduce((max, r) => {
        const m = String(r.id).match(/\d+/);
        return m ? Math.max(max, Number(m[0])) : max;
      }, 106);
      const txId = `PTX-${String(maxTx + 1).padStart(4, '0')}`;
      await sql`
        UPDATE wallets
        SET
          balance_points = GREATEST(0, balance_points - ${totals.redeemablePoints}),
          lifetime_redeemed_points = lifetime_redeemed_points + ${totals.redeemablePoints},
          updated_at = NOW()
        WHERE id = ${wallet.id}
      `;
      await sql`
        INSERT INTO point_transactions (id, wallet_id, tx_type, points_delta, rupiah_equivalent, reference_id, description)
        VALUES (
          ${txId}, ${wallet.id}, 'REDEEM_ORDER', ${-totals.redeemablePoints},
          ${totals.redeemablePoints * POINT_VALUE_IDR}, ${orderId},
          ${`Tukar Poin untuk Pesanan ${orderId}`}
        )
      `;
    }

    // Decrement retail stock for B2C items if provided
    if (Array.isArray(body.items)) {
      for (const item of body.items) {
        if (item?.productId && item?.quantityKg > 0) {
          await sql`
            UPDATE retail_products
            SET stock_available_kg = GREATEST(0, stock_available_kg - ${Number(item.quantityKg)})
            WHERE id = ${String(item.productId)}
          `;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      order: mapOrderRow(created, []),
      pointsRedeemed: totals.redeemablePoints,
    }, { status: 201 });
  } catch (error) {
    console.error('Buat pesanan gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal membuat pesanan' }, { status: 500 });
  }
}
