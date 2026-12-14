'use client';

import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import { formatDateId, formatRupiah } from '@/lib/format';

export default function DesktopHarvestPage() {
  const { ponds, allocationOffers, respondToAllocation } = useMitraStore();

  const handleDecision = async (offerId: string, accept: boolean) => {
    try {
      await respondToAllocation(offerId, accept);
      toast.success(
        accept ? `Kontrak ${offerId} disetujui!` : `Penawaran ${offerId} ditolak.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui status penawaran.');
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Pasar & Penjualan Panen"
        subtitle={`${allocationOffers.filter((o) => o.status === 'Ditawarkan').length} penawaran menunggu respons`}
        breadcrumb="Sirkular / Pasar & Penjualan"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-6">
        <section className="bg-white border border-[#e7eff4] rounded-2xl p-5 space-y-3">
          <h2 className="text-[16px] font-bold">Penawaran Kontrak Suplai B2B</h2>
          {allocationOffers.length === 0 ? (
            <p className="text-[13px] text-[#64748b] py-4">
              Belum ada penawaran kontrak suplai dari buyer B2B saat ini.
            </p>
          ) : (
            <div className="space-y-3">
              {allocationOffers.map((off) => (
                <div
                  key={off.id}
                  className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#00629b]">{off.id}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-[#e2e8f0]">
                        {off.status}
                      </span>
                    </div>
                    <p className="text-[14px] font-bold mt-1">
                      {off.buyerName} · {off.allocatedKg} kg {off.species} ({off.pondName})
                    </p>
                    <p className="text-[12px] text-[#64748b]">
                      Estimasi Nilai {formatRupiah(off.estimatedPayoutIdr)} · Kirim {formatDateId(off.targetHarvestDate)}
                    </p>
                  </div>

                  {off.status === 'Ditawarkan' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecision(off.id, false)}
                        className="h-9 px-3.5 rounded-xl bg-white border border-rose-200 text-rose-600 text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="size-4" />
                        <span>Tolak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecision(off.id, true)}
                        className="h-9 px-4 rounded-xl bg-[#00629b] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="size-4" />
                        <span>Terima Kontrak</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white border border-[#e7eff4] rounded-2xl p-5 space-y-3">
          <h2 className="text-[16px] font-bold">Jadwal Panen Kolam Aktif</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {ponds.map((p) => (
              <div key={p.id} className="rounded-xl border border-[#e2e8f0] p-3.5 space-y-1">
                <p className="text-[14px] font-bold">{p.name} · {p.species}</p>
                <p className="text-[12px] text-[#64748b]">
                  Jendela Panen: {p.harvest.windowStart} s/d {p.harvest.windowEnd}
                </p>
                <p className="text-[12px] font-semibold text-[#00629b]">
                  {p.harvest.estimatedBiomassKg} kg ({p.harvest.readinessStatus})
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
