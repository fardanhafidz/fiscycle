import { NextResponse, type NextRequest } from 'next/server';
import { POINTS_PER_KG, POINT_VALUE_IDR } from '@/lib/constants';
import { getDb, toNum } from '@/lib/server/db';
import { requireRole } from '@/lib/server/session';
import { mapContributionRow } from '@/lib/server/mappers';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireRole(['admin', 'mitra']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const actualKg = Number(body?.actualKg ?? 0);
  const qualityGrade = String(body?.qualityGrade || 'A');
  const targetBsfBatchId = String(body?.targetBsfBatchId || 'BSF-04');

  if (!Number.isFinite(actualKg) || actualKg <= 0) {
    return NextResponse.json({ ok: false, error: 'Berat aktual harus lebih dari 0 kg' }, { status: 400 });
  }

  try {
    const sql = getDb();
    const [contrib] = await sql`SELECT * FROM waste_contributions WHERE id = ${id} LIMIT 1`;
    if (!contrib) return NextResponse.json({ ok: false, error: 'Setoran tidak ditemukan' }, { status: 404 });

    const points = Math.round(actualKg * POINTS_PER_KG);

    const [updatedContrib] = await sql`
      UPDATE waste_contributions
      SET
        status = 'Diterima',
        actual_kg = ${actualKg},
        quality_grade = ${qualityGrade},
        points_awarded = ${points},
        bsf_batch_id = ${targetBsfBatchId},
        verified_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;

    // Credit wallet if contributor has a wallet
    if (contrib.contributor_user_id) {
      const [wallet] = await sql`
        SELECT * FROM wallets WHERE user_id = ${contrib.contributor_user_id} LIMIT 1
      `;
      if (wallet) {
        const allTxs = await sql`SELECT id FROM point_transactions`;
        const maxNum = allTxs.reduce((max, r) => {
          const m = String(r.id).match(/\d+/);
          return m ? Math.max(max, Number(m[0])) : max;
        }, 105);
        const txId = `PTX-${String(maxNum + 1).padStart(4, '0')}`;
        const rp = points * POINT_VALUE_IDR;
        const desc = `Setoran Sampah Organik ${actualKg} kg (${id})`;

        await sql`
          UPDATE wallets
          SET
            balance_points = balance_points + ${points},
            lifetime_earned_points = lifetime_earned_points + ${points},
            total_waste_contributed_kg = total_waste_contributed_kg + ${actualKg},
            updated_at = NOW()
          WHERE id = ${wallet.id}
        `;

        await sql`
          INSERT INTO point_transactions (id, wallet_id, tx_type, points_delta, rupiah_equivalent, reference_id, description)
          VALUES (${txId}, ${wallet.id}, 'EARN_WASTE', ${points}, ${rp}, ${id}, ${desc})
        `;
      }
    }

    // Link verified waste to BSF batch
    const [batch] = await sql`SELECT id, organic_input_total_kg, source_contribution_ids FROM bsf_batches WHERE id = ${targetBsfBatchId} LIMIT 1`;
    if (batch) {
      const existingSources = Array.isArray(batch.source_contribution_ids)
        ? (batch.source_contribution_ids as string[])
        : [];
      const nextSources = existingSources.includes(id) ? existingSources : [...existingSources, id];
      const nextInput = toNum(batch.organic_input_total_kg, 0) + actualKg;
      await sql`
        UPDATE bsf_batches
        SET organic_input_total_kg = ${nextInput}, source_contribution_ids = ${JSON.stringify(nextSources)}::jsonb
        WHERE id = ${targetBsfBatchId}
      `;
    }

    return NextResponse.json({
      ok: true,
      contribution: mapContributionRow(updatedContrib),
      pointsAwarded: points,
    });
  } catch (error) {
    console.error('Verifikasi limbah gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memverifikasi setoran limbah' }, { status: 500 });
  }
}
