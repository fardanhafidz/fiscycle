'use client';

import React from 'react';
import Link from 'next/link';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import { formatWeightKg } from '@/lib/format';

export default function DesktopProductionPage() {
  const { farm, ponds, devices } = useMitraStore();

  const totalBiomassKg = ponds.reduce((s, p) => s + (p.harvest.estimatedBiomassKg || 0), 0);
  const totalTargetFeed = ponds.reduce((s, p) => s + (p.feed.dailyTargetKg || 0), 0);
  const totalRealizedFeed = ponds.reduce((s, p) => s + (p.feed.realizedTodayKg || 0), 0);
  const onlineDevices = devices.filter((d) => d.status === 'Online').length;

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Ringkasan Produksi"
        subtitle={`${farm.name || 'Tambak Mitra'} · ${ponds.length} kolam · ${onlineDevices}/${devices.length} sensor online`}
        breadcrumb="Operasional / Ringkasan Produksi"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[12px] text-[#64748b]">Total Biomassa Hidup</p>
            <p className="text-[26px] font-extrabold">{formatWeightKg(totalBiomassKg)}</p>
          </div>
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[12px] text-[#64748b]">Realisasi Pakan Hari Ini</p>
            <p className="text-[26px] font-extrabold">
              {Math.round(totalRealizedFeed)} / {Math.round(totalTargetFeed)} kg
            </p>
          </div>
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4">
            <p className="text-[12px] text-[#64748b]">Kolam Siap / Mendekati Panen</p>
            <p className="text-[26px] font-extrabold">
              {ponds.filter((p) => p.harvest.readinessStatus !== 'Belum Siap').length}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#e7eff4] rounded-2xl overflow-hidden">
          <table className="w-full text-left text-[12px]">
            <thead className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[#64748b] uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Kolam</th>
                <th className="py-3 px-4">Fase</th>
                <th className="py-3 px-4">Umur</th>
                <th className="py-3 px-4">Biomassa</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf2f7]">
              {ponds.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-bold">{p.name} ({p.species})</td>
                  <td className="py-3 px-4">{p.cycleStage}</td>
                  <td className="py-3 px-4">Hari ke-{p.cycleDay}</td>
                  <td className="py-3 px-4 font-semibold">{p.harvest.estimatedBiomassKg} kg</td>
                  <td className="py-3 px-4">{p.status}</td>
                  <td className="py-3 px-4">
                    <Link href={`/desktop/ponds/${p.id}`} className="text-[#00629b] font-semibold hover:underline">
                      Detail →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
