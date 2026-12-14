'use client';

import React, { useState } from 'react';
import { Download, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';

export default function DesktopFeedPage() {
  const { ponds, logFeedForPond } = useMitraStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [pondId, setPondId] = useState('');
  const [feedKg, setFeedKg] = useState('12');
  const [feedType, setFeedType] = useState('Pelet + Maggot BSF');
  const [saving, setSaving] = useState(false);

  const totalTarget = ponds.reduce((s, p) => s + (p.feed.dailyTargetKg || 0), 0);
  const totalRealized = ponds.reduce((s, p) => s + (p.feed.realizedTodayKg || 0), 0);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pondId || saving) return;
    setSaving(true);
    try {
      await logFeedForPond(pondId, Number(feedKg) || 10, feedType);
      toast.success('Log pakan berhasil dicatat!');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mencatat pakan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadCsv = () => {
    const header = ['Kolam', 'Komoditas', 'Target Harian kg', 'Realisasi kg', 'BSF Share %', 'Bobot Rata-rata g'];
    const rows = ponds.map((p) => [
      p.name,
      p.species,
      p.feed.dailyTargetKg,
      p.feed.realizedTodayKg,
      p.feed.bsfMaggotSharePct,
      p.harvest.avgWeightG,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fiscycle-pakan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Laporan pakan CSV diunduh!');
  };

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Pakan & Pertumbuhan"
        subtitle={`Realisasi hari ini ${Math.round(totalRealized)} kg dari target ${Math.round(totalTarget)} kg`}
        breadcrumb="Operasional / Pakan & Pertumbuhan"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="h-10 px-4 rounded-xl bg-white border border-[#cbd5e1] text-[#00629b] text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="size-4" />
            <span>Unduh CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPondId(ponds[0]?.id || '');
              setModalOpen(true);
            }}
            className="h-10 px-4 rounded-xl bg-[#00629b] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Catat Pakan</span>
          </button>
        </div>

        <div className="bg-white border border-[#e7eff4] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[#64748b] uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Kolam</th>
                <th className="py-3 px-4">Komoditas</th>
                <th className="py-3 px-4">Target Harian</th>
                <th className="py-3 px-4">Realisasi Hari Ini</th>
                <th className="py-3 px-4">Porsi BSF</th>
                <th className="py-3 px-4">Bobot Rata-rata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f7]">
              {ponds.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-bold">{p.name}</td>
                  <td className="py-3 px-4">{p.species}</td>
                  <td className="py-3 px-4">{p.feed.dailyTargetKg} kg</td>
                  <td className="py-3 px-4 font-semibold">{p.feed.realizedTodayKg} kg</td>
                  <td className="py-3 px-4 text-[#0d9488] font-semibold">{p.feed.bsfMaggotSharePct}%</td>
                  <td className="py-3 px-4">{p.harvest.avgWeightG} g</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleLog} className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold">Catat Pemberian Pakan</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 text-slate-400">
                <X className="size-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Kolam</span>
              <select
                value={pondId}
                onChange={(e) => setPondId(e.target.value)}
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
              <span className="text-[12px] font-semibold">Jumlah Pakan (kg)</span>
              <input
                type="number"
                step="0.5"
                value={feedKg}
                onChange={(e) => setFeedKg(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Jenis Pakan</span>
              <input
                type="text"
                value={feedType}
                onChange={(e) => setFeedType(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-[#00629b] text-white text-[12px] font-bold disabled:opacity-60"
            >
              {saving ? 'Menyimpan...' : 'Simpan Log Pakan'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
