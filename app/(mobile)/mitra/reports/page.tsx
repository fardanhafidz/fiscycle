'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, FileText, FileSpreadsheet } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading, formatWeightKg } from '@/lib/format';
import {
  fetchPondRangeReadings,
  bucketReadingsForChart,
  type ChartTimeRange,
} from '@/lib/sensorRange';
import type { NormalizedReading } from '@/lib/types/pools';

export default function MitraReportsPage() {
  const farm = useMitraStore((s) => s.farm);
  const ponds = useMitraStore((s) => s.ponds);
  const devices = useMitraStore((s) => s.devices);
  const getPondSummaryCounts = useMitraStore((s) => s.getPondSummaryCounts);

  const [timeRange, setTimeRange] = useState<ChartTimeRange>('1d');
  const [rangedReadings, setRangedReadings] = useState<NormalizedReading[] | null>(
    null
  );
  const [loadingRange, setLoadingRange] = useState(false);

  const counts = useMemo(() => getPondSummaryCounts(), [getPondSummaryCounts, ponds]);

  const totalBiomassKg = useMemo(
    () => ponds.reduce((acc, p) => acc + p.harvest.estimatedBiomassKg, 0),
    [ponds]
  );

  const onlineDevices = useMemo(
    () => devices.filter((d) => d.status === 'Online').length,
    [devices]
  );

  const avgPh = useMemo(() => {
    const valid = ponds
      .map((p) => p.telemetry.ph)
      .filter((v): v is number => v != null);
    if (valid.length === 0) return null;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
  }, [ponds]);

  const avgTemp = useMemo(() => {
    const valid = ponds
      .map((p) => p.telemetry.temperatureC)
      .filter((v): v is number => v != null);
    if (valid.length === 0) return null;
    return valid.reduce((a, b) => a + b, 0) / valid.length;
  }, [ponds]);

  const primaryPond = ponds[0] ?? null;
  const primaryPondId = primaryPond?.id ?? null;
  const primaryRecordedAt = primaryPond?.telemetry.recordedAt ?? null;

  useEffect(() => {
    if (!primaryPondId) return;
    const controller = new AbortController();

    (async () => {
      await Promise.resolve();
      if (controller.signal.aborted) return;
      setLoadingRange(true);
      try {
        const rows = await fetchPondRangeReadings(
          primaryPondId,
          timeRange,
          primaryRecordedAt,
          controller.signal
        );
        if (!controller.signal.aborted) {
          setRangedReadings(rows);
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setRangedReadings(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingRange(false);
        }
      }
    })();

    return () => controller.abort();
  }, [primaryPondId, primaryRecordedAt, timeRange]);

  const historyBars = useMemo(() => {
    if (rangedReadings !== null) {
      const buckets = bucketReadingsForChart(
        rangedReadings,
        timeRange,
        timeRange === '1d' ? 6 : 7
      );
      return buckets.map((b) => {
        const ph = b.ph ?? 0;
        const temp = b.temperatureC ?? 0;
        return {
          label: b.label,
          phPct: ph > 0 ? Math.min(100, Math.max(15, (ph / 10) * 100)) : 8,
          tempPct: temp > 0 ? Math.min(100, Math.max(15, (temp / 40) * 100)) : 8,
          ph: b.ph,
          temp: b.temperatureC,
        };
      });
    }

    const fallback = primaryPond?.telemetryHistory ?? [];
    return fallback.slice(-6).map((pt) => ({
      label: pt.dayLabel,
      phPct: Math.min(100, Math.max(15, (pt.ph / 10) * 100)),
      tempPct: Math.min(100, Math.max(15, (pt.temperatureC / 40) * 100)),
      ph: pt.ph as number | null,
      temp: pt.temperatureC as number | null,
    }));
  }, [rangedReadings, timeRange, primaryPond]);

  const handleExport = (type: 'PDF' | 'Excel') => {
    toast.success(`Laporan monitoring ${type} disiapkan`, {
      description: `${farm.name} (${ponds.length} kolam) berhasil diekspor.`,
    });
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen pb-8">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] grid grid-cols-12 items-center px-4 pt-[14px] pb-[15px] sticky top-0 z-20">
        <div className="col-span-2">
          <Link
            href="/mitra/dashboard"
            aria-label="Kembali ke Beranda"
            className="size-[36px] rounded-full bg-[#f1f5f9] border border-[#cbd5e1] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold leading-[22px] text-[#0f172a]">
          Laporan Monitoring
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Section - Metrik Real Tambak (2x2 Grid) */}
        <section className="grid grid-cols-2 gap-[10px]">
          <div className="bg-[#e6f7f4] rounded-[16px] p-3 flex flex-col gap-0.5">
            <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
              Estimasi Biomassa
            </span>
            <span className="text-[20px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
              {formatWeightKg(totalBiomassKg)}
            </span>
            <span className="text-[11px] font-medium leading-[16px] text-[#0c6b98]">
              {ponds.length} kolam terdaftar
            </span>
          </div>

          <div className="bg-[#ebf5fa] rounded-[16px] p-3 flex flex-col gap-0.5">
            <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
              Status Kolam
            </span>
            <span className="text-[20px] font-bold leading-[28px] text-[#0f172a] tabular-nums">
              {counts.baik}/{counts.total} Baik
            </span>
            <span className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
              {counts.perhatian + counts.kritis} perlu perhatian
            </span>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-0.5">
            <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
              Rata-rata Air
            </span>
            <span className="text-[16px] font-semibold leading-[22px] text-[#0f172a] tabular-nums">
              pH {formatReading(avgPh, 2)}
            </span>
            <span className="text-[11px] font-medium leading-[16px] text-[#0c6b98]">
              Suhu {avgTemp != null ? `${formatReading(avgTemp, 1)}°C` : '—'}
            </span>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-0.5">
            <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
              Perangkat IoT
            </span>
            <span className="text-[16px] font-semibold leading-[22px] text-[#0f172a] tabular-nums">
              {onlineDevices}/{devices.length} Online
            </span>
            <span className="text-[11px] font-medium leading-[16px] text-[#64748b]">
              {farm.sensorLastSyncedText}
            </span>
          </div>
        </section>

        {/* Section - Riwayat Sensor (1 Hari / 7 Hari Toggle) */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-[10px]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
                Riwayat pH &amp; Suhu
              </h2>
              <p className="text-[10px] font-medium text-[#64748b]">
                {primaryPond?.name ?? 'Kolam Utama'}
                {loadingRange ? ' • Memuat...' : ''}
              </p>
            </div>

            <div className="bg-[#f1f5f9] border border-[#e2e8f0] rounded-full p-[2px] flex items-center shrink-0">
              <button
                type="button"
                onClick={() => setTimeRange('1d')}
                className={`px-2.5 py-[2px] rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                  timeRange === '1d'
                    ? 'bg-[#0c6b98] text-white'
                    : 'text-[#64748b]'
                }`}
              >
                1 Hari
              </button>
              <button
                type="button"
                onClick={() => setTimeRange('7d')}
                className={`px-2.5 py-[2px] rounded-full text-[10px] font-semibold cursor-pointer transition-colors ${
                  timeRange === '7d'
                    ? 'bg-[#0c6b98] text-white'
                    : 'text-[#64748b]'
                }`}
              >
                7 Hari
              </button>
            </div>
          </div>

          {historyBars.length > 0 ? (
            <>
              <div
                className="h-[96px] grid gap-2 items-end pt-3 px-1"
                style={{
                  gridTemplateColumns: `repeat(${historyBars.length}, minmax(0, 1fr))`,
                }}
              >
                {historyBars.map((item) => (
                  <div
                    key={item.label}
                    className="flex flex-col items-center gap-1.5 h-full justify-end"
                  >
                    <div className="flex items-end gap-1 h-[68px] w-full justify-center">
                      <div
                        className="w-[10px] bg-[#0c6b98] rounded-t-[4px] transition-all"
                        style={{ height: `${item.phPct}%` }}
                      />
                      <div
                        className="w-[10px] bg-[#0d9488] rounded-t-[4px] transition-all"
                        style={{ height: `${item.tempPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] leading-none text-[#64748b] truncate max-w-full">
                      {item.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t border-[#e2e8f0] pt-[9px] flex items-center justify-between gap-2 text-[11px] font-medium">
                <div className="flex items-center gap-3 text-[#64748b]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-[10px] rounded-full bg-[#0c6b98]" />
                    <span>pH Air</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-[10px] rounded-full bg-[#0d9488]" />
                    <span>Suhu Air</span>
                  </span>
                </div>
                <span className="text-[#0c6b98] tabular-nums">
                  Terbaru: pH {formatReading(historyBars.at(-1)?.ph, 2)} •{' '}
                  {historyBars.at(-1)?.temp != null
                    ? `${formatReading(historyBars.at(-1)?.temp, 1)}°C`
                    : '—'}
                </span>
              </div>
            </>
          ) : (
            <div className="py-6 text-center text-[12px] text-[#64748b]">
              {loadingRange
                ? 'Mengambil data histori sensor...'
                : `Belum ada histori pembacaan untuk rentang ${timeRange === '1d' ? '1 hari' : '7 hari'}.`}
            </div>
          )}
        </section>

        {/* Section - Rincian Kolam */}
        <section className="flex flex-col gap-3">
          <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
            Rincian Kondisi Kolam
          </h2>

          <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
            {ponds.map((pond) => (
              <Link
                key={pond.id}
                href={`/mitra/ponds/${pond.id}`}
                className="p-3 flex items-center justify-between gap-2 hover:bg-[#f8fafc] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                    {pond.name} • {pond.species}
                  </p>
                  <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                    pH {formatReading(pond.telemetry.ph, 2)} •{' '}
                    {pond.telemetry.temperatureC != null
                      ? `${formatReading(pond.telemetry.temperatureC, 1)}°C`
                      : '—'}{' '}
                    • Est. {pond.harvest.estimatedBiomassKg} kg
                  </p>
                </div>
                <span className="bg-[#e6f7f4] px-[10px] py-[2px] rounded-full text-[11px] font-medium text-[#0f172a] shrink-0">
                  {pond.status}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Export Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => handleExport('PDF')}
            className="h-[44px] rounded-full bg-[#0c6b98] hover:bg-[#09557a] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileText className="size-4" />
            <span>Unduh PDF</span>
          </button>
          <button
            type="button"
            onClick={() => handleExport('Excel')}
            className="h-[44px] rounded-full bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#0f172a] text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <FileSpreadsheet className="size-4 text-[#0d9488]" />
            <span>Unduh Excel</span>
          </button>
        </div>
      </div>
    </div>
  );
}
