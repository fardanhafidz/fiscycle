'use client';

import React, { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading, formatWeightKg } from '@/lib/format';

export default function DesktopReportsPage() {
  const { farm, ponds, bsfBatches } = useMitraStore();
  const [tab, setTab] = useState<'kolam' | 'bsf'>('kolam');

  const totalBiomass = ponds.reduce((s, p) => s + (p.harvest.estimatedBiomassKg || 0), 0);
  const totalMaggot = bsfBatches.reduce((s, b) => s + b.estimatedMaggotYieldKg, 0);

  const handleExportCsv = () => {
    const header =
      tab === 'kolam'
        ? ['Kolam', 'Komoditas', 'Status', 'pH', 'Suhu C', 'Kekeruhan NTU', 'DO mg/L', 'Amonia mg/L', 'Est Biomassa kg']
        : ['Batch ID', 'Biopond', 'Hari Siklus', 'Input Organik kg', 'Est Maggot kg', 'Status'];

    const rows =
      tab === 'kolam'
        ? ponds.map((p) => [
            p.name,
            p.species,
            p.status,
            p.telemetry.ph ?? '',
            p.telemetry.temperatureC ?? '',
            p.telemetry.turbidityNtu ?? '',
            p.telemetry.dissolvedOxygenMgL ?? 'Belum tersedia',
            p.telemetry.ammoniaMgL ?? 'Belum tersedia',
            p.harvest.estimatedBiomassKg,
          ])
        : bsfBatches.map((b) => [
            b.id,
            b.name,
            b.dayOfCycle,
            b.organicInputTotalKg,
            b.estimatedMaggotYieldKg,
            b.status,
          ]);

    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fiscycle-desktop-${tab}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Laporan CSV berhasil diunduh!');
  };

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Laporan & Analitik Tambak"
        subtitle={`${farm.name || 'Tambak Mitra'} · Biomassa ${formatWeightKg(totalBiomass)} · BSF ${formatWeightKg(totalMaggot)}`}
        breadcrumb="Analitik / Laporan"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('kolam')}
              className={`h-9 px-4 rounded-xl text-[12px] font-bold cursor-pointer ${
                tab === 'kolam' ? 'bg-[#00629b] text-white' : 'bg-white border border-[#e2e8f0]'
              }`}
            >
              Data Kolam ({ponds.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('bsf')}
              className={`h-9 px-4 rounded-xl text-[12px] font-bold cursor-pointer ${
                tab === 'bsf' ? 'bg-[#00629b] text-white' : 'bg-white border border-[#e2e8f0]'
              }`}
            >
              Produksi BSF ({bsfBatches.length})
            </button>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => typeof window !== 'undefined' && window.print()}
              className="h-9 px-4 rounded-xl bg-white border border-[#cbd5e1] text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="size-4" /> Cetak / PDF
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-4 rounded-xl bg-[#00629b] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="size-4" /> Unduh CSV
            </button>
          </div>
        </div>

        <div className="bg-white border border-[#e7eff4] rounded-2xl overflow-x-auto">
          {tab === 'kolam' ? (
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[#64748b] uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Kolam</th>
                  <th className="py-3 px-4">Komoditas</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">pH</th>
                  <th className="py-3 px-4">Suhu</th>
                  <th className="py-3 px-4">DO</th>
                  <th className="py-3 px-4">Amonia</th>
                  <th className="py-3 px-4">Biomassa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2f7]">
                {ponds.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-4 font-bold">{p.name}</td>
                    <td className="py-3 px-4">{p.species}</td>
                    <td className="py-3 px-4">{p.status}</td>
                    <td className="py-3 px-4">{formatReading(p.telemetry.ph, 1)}</td>
                    <td className="py-3 px-4">{formatReading(p.telemetry.temperatureC, 1)}°C</td>
                    <td className="py-3 px-4">
                      {p.telemetry.dissolvedOxygenMgL != null
                        ? `${formatReading(p.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                        : 'Belum tersedia'}
                    </td>
                    <td className="py-3 px-4">
                      {p.telemetry.ammoniaMgL != null ? `${p.telemetry.ammoniaMgL} mg/L` : 'Belum tersedia'}
                    </td>
                    <td className="py-3 px-4 font-bold">{p.harvest.estimatedBiomassKg} kg</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-[12px]">
              <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[#64748b] uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Batch</th>
                  <th className="py-3 px-4">Hari</th>
                  <th className="py-3 px-4">Input Organik</th>
                  <th className="py-3 px-4">Est. Maggot</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf2f7]">
                {bsfBatches.map((b) => (
                  <tr key={b.id}>
                    <td className="py-3 px-4 font-bold">{b.name}</td>
                    <td className="py-3 px-4">H-{b.dayOfCycle}</td>
                    <td className="py-3 px-4">{b.organicInputTotalKg} kg</td>
                    <td className="py-3 px-4 font-bold">{b.estimatedMaggotYieldKg} kg</td>
                    <td className="py-3 px-4">{b.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
