import { NextResponse, type NextRequest } from 'next/server';
import { formatPartnerToken } from '@/lib/ids';
import { getDb } from '@/lib/server/db';
import { mapLeadRow } from '@/lib/server/mappers';
import { requireRole } from '@/lib/server/session';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireRole(['admin']);
  if (!admin) return NextResponse.json({ ok: false, error: 'Akses ditolak' }, { status: 403 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const nextStage = String(body?.nextStage || '').trim();
  if (!nextStage) return NextResponse.json({ ok: false, error: 'nextStage wajib diisi' }, { status: 400 });

  try {
    const sql = getDb();
    const [lead] = await sql`SELECT * FROM leads WHERE id = ${id} LIMIT 1`;
    if (!lead) return NextResponse.json({ ok: false, error: 'Lead tidak ditemukan' }, { status: 404 });

    let issuedToken = lead.issued_partner_token ? String(lead.issued_partner_token) : undefined;
    const needsToken = (nextStage === 'kontrak' || nextStage === 'onboarding') && !issuedToken;

    if (needsToken) {
      const allTokens = await sql`
        SELECT issued_partner_token AS token FROM leads WHERE issued_partner_token IS NOT NULL
        UNION
        SELECT partner_token AS token FROM farms WHERE partner_token IS NOT NULL
      `;
      const maxSeq = allTokens.reduce((max, r) => {
        const m = String(r.token).match(/\d+$/);
        return m ? Math.max(max, Number(m[0])) : max;
      }, 28);
      issuedToken = formatPartnerToken(maxSeq + 1);
    }

    const existingNotes = Array.isArray(lead.notes) ? (lead.notes as string[]) : [];
    const nextNotes = needsToken && issuedToken
      ? [...existingNotes, `Token mitra ${issuedToken} diterbitkan oleh ${admin.name}`]
      : existingNotes;

    const [updated] = await sql`
      UPDATE leads
      SET
        stage = ${nextStage},
        issued_partner_token = ${issuedToken ?? null},
        notes = ${JSON.stringify(nextNotes)}::jsonb
      WHERE id = ${id}
      RETURNING *
    `;

    return NextResponse.json({
      ok: true,
      lead: mapLeadRow(updated),
      issuedToken: needsToken ? issuedToken : undefined,
    });
  } catch (error) {
    console.error('Update stage lead gagal', error);
    return NextResponse.json({ ok: false, error: 'Gagal memperbarui tahap prospek' }, { status: 500 });
  }
}
