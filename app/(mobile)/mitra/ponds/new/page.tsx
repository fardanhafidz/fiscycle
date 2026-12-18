'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Cpu, ClipboardList, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import type { FishSpecies } from '@/lib/types';

interface SpeciesChoice {
  label: string;
  value: FishSpecies;
}

const SPECIES_OPTIONS: SpeciesChoice[] = [
  { label: 'Nila Merah', value: 'Nila' },
  { label: 'Lele', value: 'Lele' },
  { label: 'Bandeng', value: 'Bandeng' },
];

export default function MitraNewPondPage() {
  const router = useRouter();
  const farm = useMitraStore((s) => s.farm);
  const ponds = useMitraStore((s) => s.ponds);
  const addPondDuringOnboarding = useMitraStore(
    (s) => s.addPondDuringOnboarding
  );

  const [pondName, setPondName] = useState<string>(
    `Kolam ${ponds.length + 1}`
  );
  const [selectedSpecies, setSelectedSpecies] =
    useState<SpeciesChoice>(SPECIES_OPTIONS[0]);
  const [stockCount, setStockCount] = useState<number>(3500);
  const [diameterLabel, setDiameterLabel] = useState<string>('8 m (Bioflok)');
  const [stockedDate, setStockedDate] = useState<string>('2026-10-25');
  const [targetWeightG, setTargetWeightG] = useState<number>(250);
  const [sensorMode, setSensorMode] = useState<'iot' | 'manual'>('iot');
  const [submitting, setSubmitting] = useState(false);

  const handleSavePond = async () => {
    const cleanName = pondName.trim();
    if (!cleanName) {
      toast.error('Nama kolam wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const parsedDiameter = parseFloat(diameterLabel) || 8;
      const estimatedAreaM2 = Math.round(
        Math.PI * Math.pow(parsedDiameter / 2, 2)
      );

      await addPondDuringOnboarding({
        farmId: farm.id || 'FARM-0028',
        name: cleanName,
        species: selectedSpecies.value,
        status: 'Baik',
        areaM2: Math.max(20, estimatedAreaM2),
        depthM: 1.5,
        stockedDate: stockedDate || '2026-10-25',
        initialPopulation: Math.max(100, stockCount),
        cycleDay: 1,
        cycleStage: 'Tebar Benih',
        imageUrl: '/images/pond-1.jpg',
        sourceType: 'manual',
      });

      toast.success(`${cleanName} (${selectedSpecies.label}) berhasil disimpan!`, {
        description: `Target panen ${targetWeightG} g/ekor telah dijadwalkan.`,
      });
      router.push('/mitra/ponds');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal menyimpan kolam baru'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen pb-[118px]">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] grid grid-cols-12 items-center px-4 pt-[14px] pb-[15px] sticky top-0 z-20">
        <div className="col-span-2">
          <Link
            href="/mitra/ponds"
            aria-label="Kembali ke Kolam"
            className="size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Tambah Kolam Baru
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Section - Identitas Kolam */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[17px] flex flex-col gap-3">
          {/* Nama Kolam */}
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
              Nama Kolam
            </span>
            <input
              type="text"
              value={pondName}
              onChange={(e) => setPondName(e.target.value)}
              placeholder="Kolam 7"
              className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-[13px] rounded-[12px] text-[13px] text-[#0f172a] focus:outline-none focus:border-[#0c6b98]"
            />
          </label>

          {/* Komoditas Ikan */}
          <div className="flex flex-col gap-[6px]">
            <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
              Komoditas Ikan
            </span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup">
              {SPECIES_OPTIONS.map((opt) => {
                const active = selectedSpecies.label === opt.label;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setSelectedSpecies(opt)}
                    className={`h-[40px] rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0c6b98] text-white'
                        : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2x2 Input Grid */}
          <div className="grid grid-cols-2 gap-[10px]">
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                Tebar (ekor)
              </span>
              <input
                type="number"
                min={100}
                value={stockCount}
                onChange={(e) => setStockCount(Number(e.target.value) || 0)}
                className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-[13px] rounded-[12px] text-[13px] text-[#0f172a] focus:outline-none focus:border-[#0c6b98]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                Diameter / Luas
              </span>
              <input
                type="text"
                value={diameterLabel}
                onChange={(e) => setDiameterLabel(e.target.value)}
                className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-[13px] rounded-[12px] text-[13px] text-[#0f172a] focus:outline-none focus:border-[#0c6b98]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                Tanggal Tebar
              </span>
              <input
                type="date"
                value={stockedDate}
                onChange={(e) => setStockedDate(e.target.value)}
                className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-[11px] rounded-[12px] text-[13px] text-[#0f172a] focus:outline-none focus:border-[#0c6b98]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                Target Panen (g/ekor)
              </span>
              <input
                type="number"
                min={50}
                value={targetWeightG}
                onChange={(e) => setTargetWeightG(Number(e.target.value) || 0)}
                className="bg-[#f8fafc] border border-[#e2e8f0] h-[44px] px-[13px] rounded-[12px] text-[13px] text-[#0f172a] focus:outline-none focus:border-[#0c6b98]"
              />
            </label>
          </div>
        </section>

        {/* Section - Pasangkan Sensor IoT */}
        <section className="flex flex-col gap-2">
          <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
            Pasangkan Sensor IoT
          </h2>

          <button
            type="button"
            onClick={() => setSensorMode('iot')}
            className={`w-full rounded-[12px] p-[13px] flex items-center justify-between text-left cursor-pointer transition-colors ${
              sensorMode === 'iot'
                ? 'bg-[#e6f7f4] border border-[#0d9488]'
                : 'bg-white border border-[#e2e8f0]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`size-[36px] rounded-full flex items-center justify-center shrink-0 ${
                  sensorMode === 'iot'
                    ? 'bg-white text-[#0d9488]'
                    : 'bg-[#f1f5f9] text-[#64748b]'
                }`}
              >
                <Cpu className="size-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                  Node #FO-07 • Siap Dipasang
                </p>
                <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                  Otomatis pantau DO, pH, Suhu
                </p>
              </div>
            </div>

            {sensorMode === 'iot' && (
              <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setSensorMode('manual')}
            className={`w-full rounded-[12px] p-[13px] flex items-center justify-between text-left cursor-pointer transition-colors ${
              sensorMode === 'manual'
                ? 'bg-[#e6f7f4] border border-[#0d9488]'
                : 'bg-white border border-[#e2e8f0]'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`size-[36px] rounded-full flex items-center justify-center shrink-0 ${
                  sensorMode === 'manual'
                    ? 'bg-white text-[#0d9488]'
                    : 'bg-[#f1f5f9] text-[#64748b]'
                }`}
              >
                <ClipboardList className="size-[18px]" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                  Catat Manual Tanpa Sensor
                </p>
                <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                  Input pH &amp; DO harian mandiri
                </p>
              </div>
            </div>

            {sensorMode === 'manual' && (
              <CheckCircle2 className="size-5 text-[#0d9488] shrink-0" />
            )}
          </button>
        </section>
      </div>

      {/* Floating Bottom Confirm (Flush bottom-0) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[390px] bg-white border-t border-[#e2e8f0] px-4 pt-[13px] pb-[12px] flex flex-col gap-[10px] z-30">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
            Siap Ditebar &amp; Dipantau
          </span>
          <span className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate max-w-[180px]">
            {pondName || 'Kolam Baru'} • {selectedSpecies.label}
          </span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleSavePond}
          className="bg-[#0c6b98] hover:bg-[#09557a] disabled:opacity-60 h-[44px] rounded-full text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <CheckCircle2 className="size-[18px]" />
          <span>{submitting ? 'Menyimpan...' : 'Simpan Kolam Baru'}</span>
        </button>
      </div>
    </div>
  );
}
