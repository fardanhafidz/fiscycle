'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { RefreshCw, X } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import type { CycleStage } from '@/lib/types';

const STAGES: CycleStage[] = [
  'Persiapan',
  'Tebar Benih',
  'Pertumbuhan',
  'Menjelang Panen',
  'Siap Panen',
];

export default function DesktopCyclesPage() {
  const { ponds, updatePond } = useMitraStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedPondId, setSelectedPondId] = useState('');
  const [nextStage, setNextStage] = useState<CycleStage>('Pertumbuhan');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPondId || saving) return;
    setSaving(true);
    try {
      await updatePond(selectedPondId, {
        cycleStage: nextStage,
        stockedDate: new Date().toISOString().slice(0, 10),
      });
      toast.success('Siklus budidaya berhasil diperbarui ke database!');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui siklus.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Siklus Budidaya"
        subtitle="Pemantauan fase siklus tiap kolam dari tebar benih hingga siap panen"
        breadcrumb="Operasional / Siklus Budidaya"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setSelectedPondId(ponds[0]?.id || '');
              setModalOpen(true);
            }}
            className="h-10 px-4 rounded-xl bg-[#00629b] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="size-4" />
            <span>Perbarui Siklus Kolam</span>
          </button>
        </div>

        <div className="space-y-4">
          {STAGES.map((stage) => {
            const stagePonds = ponds.filter((p) => p.cycleStage === stage);
            if (stagePonds.length === 0) return null;
            return (
              <section key={stage} className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-3">
                <h2 className="text-[14px] font-bold text-[#173251]">
                  {stage} ({stagePonds.length} kolam)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {stagePonds.map((p) => (
                    <Link
                      key={p.id}
                      href={`/desktop/ponds/${p.id}`}
                      className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3 hover:border-[#00629b] transition"
                    >
                      <p className="text-[13px] font-bold">{p.name}</p>
                      <p className="text-[11px] text-[#64748b]">
                        {p.species} · Hari ke-{p.cycleDay} · Est. {p.harvest.estimatedBiomassKg} kg
                      </p>
                      <p className="text-[11px] text-[#00629b] mt-1 font-semibold">
                        Panen: {p.harvest.windowStart}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Perbarui Fase Siklus</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="size-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Kolam</span>
              <select
                value={selectedPondId}
                onChange={(e) => setSelectedPondId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white"
              >
                {ponds.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.species})
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Fase Baru</span>
              <select
                value={nextStage}
                onChange={(e) => setNextStage(e.target.value as CycleStage)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-[#00629b] text-white text-[12px] font-bold disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
