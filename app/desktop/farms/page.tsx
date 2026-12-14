'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Plus, Waves, X } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading, formatNumberId } from '@/lib/format';
import type { FishSpecies } from '@/lib/types';

export default function DesktopFarmsPage() {
  const { farm, ponds, devices, addPondDuringOnboarding } = useMitraStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [species, setSpecies] = useState<FishSpecies>('Nila');
  const [areaM2, setAreaM2] = useState('400');
  const [population, setPopulation] = useState('3500');
  const [saving, setSaving] = useState(false);

  const handleAddPond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await addPondDuringOnboarding({
        farmId: farm.id,
        name: name.trim(),
        species,
        status: 'Baik',
        areaM2: Number(areaM2) || 400,
        depthM: 1.5,
        stockedDate: new Date().toISOString().slice(0, 10),
        initialPopulation: Number(population) || 3500,
        cycleDay: 1,
        cycleStage: 'Tebar Benih',
        imageUrl: '/images/pond-1.jpg',
      });
      toast.success(`Kolam ${name.trim()} berhasil ditambahkan!`);
      setName('');
      setModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menambah kolam.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Kolam & Tambak Saya"
        subtitle={`${farm.name || 'Tambak Mitra'} · ${farm.city || 'Indonesia'} · ID Mitra ${farm.partnerToken || '-'}`}
        breadcrumb="Operasional / Kolam & Ikan"
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-5">
        <div className="bg-white border border-[#e7eff4] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="size-11 rounded-xl bg-[#e2f3fc] text-[#00629b] flex items-center justify-center">
              <Waves className="size-5" />
            </div>
            <div>
              <h2 className="text-[16px] font-bold text-[#173251]">
                {farm.name || 'Tambak Mitra'}
              </h2>
              <p className="text-[12px] text-[#64748b]">
                {ponds.length} Kolam Aktif · {devices.filter((d) => d.status === 'Online').length}/{devices.length} Sensor Online · Sinkronisasi {farm.sensorLastSyncedText || 'Live'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="h-10 px-4 rounded-xl bg-[#00629b] hover:bg-[#005180] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" />
            <span>Tambah Kolam Baru</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ponds.map((pond) => (
            <Link
              key={pond.id}
              href={`/desktop/ponds/${pond.id}`}
              className="bg-white border border-[#e7eff4] hover:border-[#00629b] rounded-2xl p-4 space-y-3 transition shadow-xs"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[15px] font-bold text-[#173251]">{pond.name}</h3>
                  <p className="text-[11px] text-[#64748b]">
                    {pond.species} · {pond.cycleStage} · Hari ke-{pond.cycleDay}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    pond.status === 'Kritis'
                      ? 'bg-[#fee2e2] text-[#dc2626]'
                      : pond.status === 'Perhatian'
                      ? 'bg-[#fef3c7] text-[#d97706]'
                      : 'bg-[#e5f8ef] text-[#14b97c]'
                  }`}
                >
                  {pond.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[12px]">
                <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-2.5">
                  <span className="text-[10px] text-[#64748b] block">pH / Suhu</span>
                  <span className="font-bold">
                    {formatReading(pond.telemetry.ph, 1)} · {formatReading(pond.telemetry.temperatureC, 1)}°C
                  </span>
                </div>
                <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-2.5">
                  <span className="text-[10px] text-[#64748b] block">Oksigen (DO)</span>
                  <span className="font-bold text-[#64748b]">
                    {pond.telemetry.dissolvedOxygenMgL != null
                      ? `${formatReading(pond.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                      : 'Belum tersedia'}
                  </span>
                </div>
                <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-2.5">
                  <span className="text-[10px] text-[#64748b] block">Amonia (NH₃)</span>
                  <span className="font-bold text-[#64748b]">
                    {pond.telemetry.ammoniaMgL != null
                      ? `${pond.telemetry.ammoniaMgL} mg/L`
                      : 'Belum tersedia'}
                  </span>
                </div>
                <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-2.5">
                  <span className="text-[10px] text-[#64748b] block">Est. Biomassa</span>
                  <span className="font-bold text-[#00629b]">
                    {formatNumberId(pond.harvest.estimatedBiomassKg)} kg
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddPond}
            className="bg-white rounded-2xl w-full max-w-md p-5 space-y-3.5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[16px] font-bold text-[#173251]">Tambah Kolam Baru</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="size-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-[12px] font-semibold">Nama Kolam</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`Kolam ${ponds.length + 1}`}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
              />
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold">Komoditas</span>
                <select
                  value={species}
                  onChange={(e) => setSpecies(e.target.value as FishSpecies)}
                  className="w-full h-10 px-2 rounded-xl border border-slate-200 text-[13px] bg-white"
                >
                  <option value="Nila">Nila</option>
                  <option value="Bandeng">Bandeng</option>
                  <option value="Lele">Lele</option>
                  <option value="Udang Vaname">Udang Vaname</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold">Luas (m²)</span>
                <input
                  type="number"
                  value={areaM2}
                  onChange={(e) => setAreaM2(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[12px] font-semibold">Populasi</span>
                <input
                  type="number"
                  value={population}
                  onChange={(e) => setPopulation(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 text-[13px]"
                />
              </label>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 h-10 rounded-xl border border-slate-200 text-[12px] font-semibold"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 h-10 rounded-xl bg-[#00629b] text-white text-[12px] font-semibold disabled:opacity-60"
              >
                {saving ? 'Menyimpan...' : 'Simpan Kolam'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
