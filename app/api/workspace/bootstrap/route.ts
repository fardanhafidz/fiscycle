import { NextResponse } from 'next/server';
import { getDb } from '@/lib/server/db';
import { getSessionUser } from '@/lib/server/session';
import {
  mapFarmRow,
  mapPoolRowToPond,
  mapTaskRow,
  mapDeviceRow,
  mapInsightRow,
  mapBsfBatchRow,
  mapBsfAllocationRow,
  mapPointTxRow,
  mapWalletRow,
  mapContributionRow,
  mapProductRow,
  mapOrderRow,
  mapOfferRow,
  mapLeadRow,
  mapEscalationRow,
} from '@/lib/server/mappers';
import type { PoolRow } from '@/lib/server/pools/registry';
import type { CircularWallet, PointTransaction } from '@/lib/types';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: 'Belum login' }, { status: 401 });
  }

  try {
    const sql = getDb();

    const [
      farmRows,
      poolRows,
      taskRows,
      deviceRows,
      insightRows,
      batchRows,
      allocRows,
      walletRows,
      txRows,
      contribRows,
      productRows,
      orderRows,
      offerRows,
      leadRows,
      escalationRows,
      onboardingRows,
    ] = await Promise.all([
      user.role === 'mitra'
        ? sql`SELECT * FROM farms WHERE owner_user_id = ${user.id} ORDER BY created_at ASC`
        : sql`SELECT * FROM farms ORDER BY created_at ASC`,
      user.role === 'mitra'
        ? sql`SELECT * FROM pools WHERE user_id = ${user.id} AND is_active = TRUE ORDER BY created_at ASC, name ASC`
        : sql`SELECT * FROM pools WHERE is_active = TRUE ORDER BY created_at ASC, name ASC`,
      sql`SELECT * FROM farm_tasks ORDER BY created_at ASC`,
      sql`SELECT * FROM iot_devices ORDER BY id ASC`,
      sql`SELECT * FROM ai_insights ORDER BY created_at DESC`,
      sql`SELECT * FROM bsf_batches ORDER BY id ASC`,
      sql`SELECT * FROM bsf_feed_allocations ORDER BY allocated_at DESC`,
      user.role === 'admin'
        ? sql`SELECT * FROM wallets ORDER BY id ASC`
        : sql`SELECT * FROM wallets WHERE user_id = ${user.id}`,
      sql`SELECT * FROM point_transactions ORDER BY created_at DESC`,
      user.role === 'b2b' || user.role === 'b2c'
        ? sql`SELECT * FROM waste_contributions WHERE contributor_user_id = ${user.id} ORDER BY created_at DESC`
        : sql`SELECT * FROM waste_contributions ORDER BY created_at DESC`,
      sql`SELECT * FROM retail_products WHERE is_active = TRUE ORDER BY id ASC`,
      user.role === 'b2b' || user.role === 'b2c'
        ? sql`SELECT * FROM orders WHERE buyer_user_id = ${user.id} ORDER BY created_at DESC`
        : sql`SELECT * FROM orders ORDER BY created_at DESC`,
      sql`SELECT * FROM supply_allocation_offers ORDER BY created_at DESC`,
      user.role === 'admin'
        ? sql`SELECT * FROM leads ORDER BY created_at DESC`
        : Promise.resolve([]),
      user.role === 'admin'
        ? sql`SELECT * FROM escalation_tickets ORDER BY created_at DESC`
        : Promise.resolve([]),
      user.role === 'mitra'
        ? sql`SELECT * FROM mitra_onboarding_state WHERE user_id = ${user.id} LIMIT 1`
        : Promise.resolve([]),
    ]);

    const farms = farmRows.map(mapFarmRow);
    const insights = insightRows.map(mapInsightRow);
    const insightByPondId = new Map(insights.filter((i) => !i.resolved).map((i) => [i.pondId, i]));

    const ponds = (poolRows as PoolRow[]).map((r) => {
      const pond = mapPoolRowToPond(r);
      const activeInsight = insightByPondId.get(pond.id);
      if (activeInsight) pond.activeInsight = activeInsight;
      return pond;
    });

    const txsByWallet = new Map<string, PointTransaction[]>();
    for (const r of txRows) {
      const tx = mapPointTxRow(r);
      const arr = txsByWallet.get(tx.walletId) ?? [];
      arr.push(tx);
      txsByWallet.set(tx.walletId, arr);
    }

    const wallets: Record<string, CircularWallet> = {};
    for (const wRow of walletRows) {
      const id = String(wRow.id);
      wallets[id] = mapWalletRow(wRow, txsByWallet.get(id) ?? []);
    }

    const offers = offerRows.map(mapOfferRow);
    const offerIdsByOrder = new Map<string, string[]>();
    for (const o of offers) {
      const arr = offerIdsByOrder.get(o.orderId) ?? [];
      arr.push(o.id);
      offerIdsByOrder.set(o.orderId, arr);
    }

    const orders = orderRows.map((r) => {
      const id = String(r.id);
      return mapOrderRow(r, offerIdsByOrder.get(id) ?? []);
    });

    return NextResponse.json({
      ok: true,
      user,
      farm: farms[0] ?? null,
      farms,
      ponds,
      tasks: taskRows.map(mapTaskRow),
      devices: deviceRows.map(mapDeviceRow),
      insights,
      bsfBatches: batchRows.map(mapBsfBatchRow),
      bsfFeedAllocations: allocRows.map(mapBsfAllocationRow),
      allocationOffers: offers,
      wallets,
      contributions: contribRows.map(mapContributionRow),
      retailCatalog: productRows.map(mapProductRow),
      orders,
      leads: leadRows.map(mapLeadRow),
      escalations: escalationRows.map(mapEscalationRow),
      onboardingState: onboardingRows[0] ?? null,
    });
  } catch (error) {
    console.error('Bootstrap workspace gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memuat data workspace' }, { status: 500 });
  }
}
