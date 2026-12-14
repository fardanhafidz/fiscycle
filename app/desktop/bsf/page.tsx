'use client';

import React, { useState } from 'react';
import { Plus, Recycle, X } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatWeightKg } from '@/lib/format';

export default function DesktopBsfPage() {
  const { bsfBatches, bsfFeedAllocations, ponds, createBsfBatch, allocateBsfToPond } = useMitraStore();
  const contributions = useWastePointStore((s) => s.contributions);

  const [newOpen, setNewOpen] = useState(false);
  const [biopondCode, setBiopondCode] = useState('BSF-06');
  const [organicKg, setOrganicKg] = useState('45');

  const [allocOpen, setAllocOpen] = useState(false);
  const [allocBatchId, setAllocBatchId] = useState('');
  const [allocPondId, setAllocPondId] = useState('');
  const [allocKg, setAllocKg] = useState('15');
  const [saving, setSaving] = useState(false);

  const totalMaggot = bsfBatches.reduce((s, b) => s + b.estimatedMaggotYieldKg, 0);
  const totalWaste = contributions
    .filter((c) => c.status === 'Diterima')
    .reduce((s, c) => s + (c.actualKg || c.estimatedKg), 0);

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="BSF & Pakan Sirkular"
        subtitle={`${bsfBatches.length} batch aktif · Est. hasil ${formatWeightKg(totalMaggot)} dari ${formatWeightKg(totalWaste)} sampah`}
        breadcrumb="Sirkular / Budidaya BSF"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setAllocBatchId(bsfBatches[0]?.id || '');
              setAllocPondId(ponds[0]?.id || '');
              setAllocOpen(true);
            }}
            className="h-10 px-4 rounded-xl bg-white border border-[#00629b] text-[#00629b] text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Recycle className="size-4" />
            <span>Alokasikan Maggot ke Kolam</span>
          </button>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#00629b] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Buat Batch BSF</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {bsfBatches.map((b) => (
            <div key={b.id} className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-[14px] font-bold">{b.name}</p>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#e6f7f4] text-[#0d9488]">
                  {b.status}
                </span>
              </div>
              <p className="text-[11px] text-[#64748b]">
                Hari ke-{b.dayOfCycle} · Input {b.organicInputTotalKg} kg
              </p>
              <p className="text-[12px] font-semibold">
                Est. Panen {b.estimatedMaggotYieldKg} kg · Sisa {Math.max(0, b.harvestedMaggotKg - b.allocatedToFeedKg)} kg
              </p>
              <p className="text-[10px] text-[#64748b]">
                Suhu media {b.mediaTempC}°C · Kelembapan {b.mediaHumidityPct}%
              </p>
            </div>
          ))}
        </div>

        <section className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-3">
          <h2 className="text-[15px] font-bold">Riwayat Alokasi Maggot ke Kolam</h2>
          {bsfFeedAllocations.length === 0 ? (
            <p className="text-[12px] text-[#64748b]">Belum ada riwayat alokasi maggot.</p>
          ) : (
            <div className="divide-y divide-[#edf2f7]">
              {bsfFeedAllocations.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between text-[12px]">
                  <div>
                    <p className="font-bold">
                      {a.pondName} · {a.maggotKg} kg maggot
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      Batch {a.batchId} · {new Date(a.allocatedAt).toLocaleDateString('id-ID')}
                    </p>
                  </div>
                  <span className="text-[#0d9488] font-semibold">Teralokasi</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {newOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (saving) return;
              setSaving(true);
              try {
                await createBsfBatch({
                  biopondCode,
                  organicInputTotalKg: Number(organicKg) || 30,
                });
                toast.success('Batch BSF baru berhasil dibuat!');
                setNewOpen(false);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Gagal membuat batch BSF.');
              } finally {
                setSaving(false);
              }
            }}
            className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Buat Batch BSF Baru</h3>
              <button type="button" onClick={() => setNewOpen(false)} className="p-1 text-slate-400">
                <X className="size-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Kode Biopond</span>
              <input
                type="text"
                value={biopondCode}
                onChange={(e) => setBiopondCode(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Media Organik Awal (kg)</span>
              <input
                type="number"
                value={organicKg}
                onChange={(e) => setOrganicKg(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-[#00629b] text-white text-[12px] font-bold"
            >
              {saving ? 'Menyimpan...' : 'Buat Batch'}
            </button>
          </form>
        </div>
      )}

      {allocOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!allocBatchId || !allocPondId || saving) return;
              setSaving(true);
              try {
                await allocateBsfToPond(allocBatchId, allocPondId, Number(allocKg) || 10);
                toast.success('Pakan maggot dialokasikan ke kolam!');
                setAllocOpen(false);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Gagal mengalokasikan maggot.');
              } finally {
                setSaving(false);
              }
            }}
            className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Alokasi Maggot ke Kolam</h3>
              <button type="button" onClick={() => setAllocOpen(false)} className="p-1 text-slate-400">
                <X className="size-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Batch BSF</span>
              <select
                value={allocBatchId}
                onChange={(e) => setAllocBatchId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white"
              >
                {bsfBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Kolam Tujuan</span>
              <select
                value={allocPondId}
                onChange={(e) => setAllocPondId(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px] bg-white"
              >
                {ponds.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Jumlah Maggot (kg)</span>
              <input
                type="number"
                value={allocKg}
                onChange={(e) => setAllocKg(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-[#00629b] text-white text-[12px] font-bold"
            >
              {saving ? 'Menyimpan...' : 'Alokasikan'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
