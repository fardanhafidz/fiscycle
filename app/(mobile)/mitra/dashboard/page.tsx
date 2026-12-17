'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Bell,
  Plus,
  ArrowRight,
  Check,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import ExpoAiFleetRadar from '@/components/ai/ExpoAiFleetRadar';
import { isSeededDemoAccount } from '@/lib/seededAccount';
import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatReading, formatWeightKg } from '@/lib/format';

export default function MitraDashboardPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const {
    farm,
    ponds,
    tasks,
    devices,
    bsfBatches,
    allocationOffers,
    getPondSummaryCounts,
    loadSensorPonds,
    resolvePondAlert,
    toggleTaskCompleted,
  } = useMitraStore();
  const isSeededDemo = isSeededDemoAccount(currentUser);
  const contributions = useWastePointStore((s) => s.contributions);

  const summary = getPondSummaryCounts();
  const criticalPond =
    ponds.find((p) => p.status === 'Kritis') ||
    ponds.find((p) => p.status === 'Perhatian');
  const pendingOffers = allocationOffers.filter((o) => o.status === 'Ditawarkan');
  const onlineDevices = devices.filter((d) => d.status === 'Online').length;

  const firstName = (currentUser?.name || 'Mitra').split(' ')[0];
  const initial = firstName.charAt(0).toUpperCase() || 'M';

  const totalWasteKg = contributions
    .filter((c) => c.status === 'Diterima')
    .reduce((acc, c) => acc + (c.actualKg || c.estimatedKg), 0);
  const totalBsfKg = bsfBatches.reduce((acc, b) => acc + b.estimatedMaggotYieldKg, 0);
  const completedTasks = tasks.filter((t) => t.completed).length;
  const estRevenueIdr = ponds.reduce(
    (acc, p) => acc + (p.harvest?.estimatedBiomassKg || 0) * 32000,
    0
  );
  const estRevenueLabel =
    estRevenueIdr >= 1_000_000
      ? `Rp ${(estRevenueIdr / 1_000_000).toFixed(1).replace('.', ',')} jt`
      : `Rp ${Math.round(estRevenueIdr / 1_000)} rb`;

  const handleQuickResolve = async (pondId: string, pondName: string) => {
    try {
      await resolvePondAlert(pondId);
      toast.success(`${pondName} ditandai ditangani`, {
        description: 'Status kolam diperbarui menjadi Baik di database.',
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui status kolam.');
    }
  };

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header - Clean Daylight Top Bar (Figma 437:2356) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 pt-3.5 pb-3.5 flex items-center justify-between sticky top-0 z-30">
        <div>
          <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
            Halo, {firstName}
          </h1>
          <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
            {farm.name || 'Tambak Mitra'} • {farm.city || 'Indonesia'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/mitra/insights"
            aria-label="Notifikasi peringatan kritis"
            className="relative size-9 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <Bell className="size-5" strokeWidth={1.85} />
            {summary.kritis > 0 && (
              <span className="absolute top-2 right-2 size-2 rounded-full bg-[#dc2626] ring-2 ring-white" />
            )}
          </Link>

          <Link
            href="/mitra/profile"
            aria-label="Profil Mitra"
            className="size-10 rounded-full border border-[#e2e8f0] bg-[#ebf5fa] flex items-center justify-center text-[14px] font-bold text-[#0c6b98] overflow-hidden"
          >
            {initial}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="p-4 flex flex-col gap-4">
        {/* Section - Ringkasan Sirkular Tambak (Figma 437:2370) */}
        <section className="bg-[#e6f7f4] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                Siklus Sirkular Tambak
              </p>
              <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                {summary.total} Kolam • {summary.baik} Baik • {summary.perhatian} Perhatian • {summary.kritis} Kritis
              </p>
            </div>

            <Link
              href="/mitra/ponds"
              className="h-9 px-3.5 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold inline-flex items-center gap-1 shrink-0 transition-colors"
            >
              <Plus className="size-4" />
              <span>Catat Pakan</span>
            </Link>
          </div>

          <Link
            href="/mitra/bsf"
            className="bg-white border border-[#e2e8f0] rounded-xl px-3.5 py-2.5 flex items-center justify-between hover:border-[#0d9488] transition-colors"
          >
            <div>
              <p className="text-[11px] font-medium text-[#64748b] leading-[16px]">
                Limbah
              </p>
              <p className="text-[14px] font-semibold text-[#0f172a] leading-[20px]">
                {formatWeightKg(totalWasteKg)}
              </p>
            </div>
            <ArrowRight className="size-4 text-[#64748b]" />
            <div>
              <p className="text-[11px] font-medium text-[#64748b] leading-[16px]">
                BSF
              </p>
              <p className="text-[14px] font-semibold text-[#0f172a] leading-[20px]">
                {formatWeightKg(totalBsfKg)}
              </p>
            </div>
            <ArrowRight className="size-4 text-[#64748b]" />
            <div className="text-right">
              <p className="text-[11px] font-medium text-[#64748b] leading-[16px]">
                Hemat Pakan
              </p>
              <p className="text-[14px] font-semibold text-[#0c6b98] leading-[20px]">
                30%
              </p>
            </div>
          </Link>
        </section>

        {isSeededDemo && (
          <ExpoAiFleetRadar
            ponds={ponds}
            variant="mobile"
            onSync={loadSensorPonds}
          />
        )}

        {/* Section - Perlu Ditangani (Figma 437:2402) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#0f172a] leading-[22px]">
              Perlu Ditangani
            </h2>
            <Link
              href="/mitra/insights"
              className="text-[11px] font-medium text-[#0c6b98] hover:underline"
            >
              Lihat semua
            </Link>
          </div>

          {criticalPond ? (
            <article className="bg-white border border-[#e2e8f0] rounded-2xl overflow-hidden">
              <div className="p-3 flex flex-col gap-3">
                <div className="aspect-video relative rounded-xl overflow-hidden bg-[#ebf5fa]">
                  <Image
                    src={criticalPond.imageUrl || '/images/pond-2.jpg'}
                    alt={`${criticalPond.name} ${criticalPond.species}`}
                    fill
                    className="object-cover"
                    sizes="360px"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                  <div className="absolute bottom-2.5 left-2.5 bg-[#fee2e2] border border-[#dc2626] rounded-full px-2.5 py-1 inline-flex items-center gap-1.5">
                    <span className="size-2 rounded-full bg-[#dc2626] animate-pulse" />
                    <span className="text-[11px] font-medium text-[#0f172a]">
                      {criticalPond.telemetry.dissolvedOxygenMgL != null
                        ? `DO ${formatReading(criticalPond.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                        : `pH ${formatReading(criticalPond.telemetry.ph, 1)} • ${formatReading(criticalPond.telemetry.temperatureC, 1)}°C`}{' '}
                      • {criticalPond.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[14px] font-semibold text-[#0f172a]">
                      {criticalPond.name} • {criticalPond.species}
                    </h3>
                    <span className="text-[11px] font-medium text-[#64748b]">
                      {(() => {
                        const ts = criticalPond.sensor?.readings?.[0]?.timestamp || criticalPond.telemetry.recordedAt;
                        return ts
                          ? new Date(ts).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Live';
                      })()}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#64748b] leading-[18px]">
                    {criticalPond.activeInsight?.summary ||
                      (criticalPond.sensor?.issues?.length
                        ? criticalPond.sensor.issues.join(' · ')
                        : 'Pantau kondisi air & periksa kincir atau kualitas air kolam.')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/mitra/ponds/${criticalPond.id}`}
                    className="flex-1 h-10 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold flex items-center justify-center transition-colors"
                  >
                    Lihat Analisis
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleQuickResolve(criticalPond.id, criticalPond.name)}
                    className="h-10 px-4 rounded-full bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] text-[#0f172a] text-[13px] font-semibold flex items-center justify-center transition-colors cursor-pointer"
                  >
                    Tandai Ditangani
                  </button>
                </div>
              </div>

              {/* Safe Waterline / Sensor Status Graphic Bar */}
              <div className="bg-[#fee2e2]/55 border-t border-[#fee2e2] px-3 py-2 flex flex-col gap-1.5">
                {criticalPond.telemetry.dissolvedOxygenMgL != null ? (
                  <>
                    <div className="flex items-center justify-between text-[11px] font-medium text-[#0f172a]">
                      <span>Batas aman DO 4,0 mg/L</span>
                      <span>
                        Saat ini {formatReading(criticalPond.telemetry.dissolvedOxygenMgL, 1)} mg/L
                      </span>
                    </div>
                    <div className="relative h-4 w-full flex items-center">
                      <div className="w-full border-t border-dashed border-[#dc2626]/70" />
                      <div
                        className="absolute bottom-0 left-0 h-2.5 bg-[#dc2626]/25 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(15, (criticalPond.telemetry.dissolvedOxygenMgL / 8) * 100))}%`,
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#0f172a]">
                    <span>
                      DO: Belum tersedia • Kekeruhan {formatReading(criticalPond.telemetry.turbidityNtu, 1)} NTU
                    </span>
                    <span className="text-[#dc2626] font-semibold">
                      TDS {criticalPond.telemetry.tdsPpm != null ? `${Math.round(criticalPond.telemetry.tdsPpm)} ppm` : '—'}
                    </span>
                  </div>
                )}
              </div>
            </article>
          ) : (
            <div className="bg-[#e6f7f4] border border-[#69caaa] rounded-2xl p-4 flex items-center gap-3">
              <div className="size-9 rounded-full bg-[#0d9488] text-white flex items-center justify-center shrink-0">
                <CheckCircle2 className="size-5" />
              </div>
              <div>
                <p className="text-[14px] font-semibold text-[#0f172a]">
                  Semua Kolam Dalam Batas Aman
                </p>
                <p className="text-[12px] text-[#64748b]">
                  Oksigen terlarut dan parameter air terpantau stabil.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Section - Tugas Hari Ini (Figma 437:2440) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#0f172a] leading-[22px]">
              Tugas Hari Ini
            </h2>
            <span className="text-[11px] font-medium text-[#64748b]">
              {completedTasks}/{tasks.length} selesai
            </span>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl divide-y divide-[#e2e8f0] overflow-hidden">
            {tasks.slice(0, 4).map((task) => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTaskCompleted(task.id)}
                className="w-full p-3 flex items-center gap-3 text-left hover:bg-[#f8fafc] transition-colors cursor-pointer"
              >
                <span
                  className={`size-5 rounded-full flex items-center justify-center shrink-0 border transition-colors ${
                    task.completed
                      ? 'bg-[#0c6b98] border-[#0c6b98] text-white'
                      : 'bg-white border-[#e2e8f0]'
                  }`}
                >
                  {task.completed && <Check className="size-3 stroke-[3]" />}
                </span>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-[14px] font-semibold leading-[20px] truncate ${
                      task.completed ? 'line-through text-[#64748b]' : 'text-[#0f172a]'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748b] leading-[16px]">
                    {task.category} • {task.scheduledTime}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Section - Kondisi Semua Kolam (Figma 437:2470) */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-[#0f172a] leading-[22px]">
              Kondisi Semua Kolam
            </h2>
            <Link
              href="/mitra/ponds"
              className="text-[11px] font-medium text-[#0c6b98] hover:underline"
            >
              Semua ({ponds.length})
            </Link>
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {ponds.map((pond) => {
              const badgeClass =
                pond.status === 'Baik'
                  ? 'bg-[#e6f7f4] text-[#0f172a]'
                  : pond.status === 'Perhatian'
                  ? 'bg-[#fef3c7] text-[#0f172a]'
                  : 'bg-[#fee2e2] text-[#0f172a]';

              return (
                <Link
                  key={pond.id}
                  href={`/mitra/ponds/${pond.id}`}
                  className="bg-white border border-[#e2e8f0] rounded-2xl p-3 w-[164px] shrink-0 flex flex-col gap-1.5 hover:border-[#0c6b98] transition-colors"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[14px] font-semibold text-[#0f172a] truncate">
                      {pond.name}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${badgeClass}`}>
                      {pond.status}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[#64748b] truncate">
                    {pond.species} • H-{pond.cycleDay}
                  </p>
                  <p className="text-[11px] font-medium text-[#0f172a] truncate">
                    pH {formatReading(pond.telemetry.ph, 1)} • {formatReading(pond.telemetry.temperatureC, 1)}°C •{' '}
                    {pond.telemetry.dissolvedOxygenMgL != null
                      ? `DO ${formatReading(pond.telemetry.dissolvedOxygenMgL, 1)}`
                      : 'DO Belum tersedia'}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Section - Ringkasan Cepat (Figma 437:2507) */}
        <section className="flex flex-col gap-3 pb-2">
          <h2 className="text-[16px] font-semibold text-[#0f172a] leading-[22px]">
            Ringkasan Cepat
          </h2>

          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/mitra/harvest"
              className="bg-white border border-[#e2e8f0] rounded-2xl p-3 flex flex-col gap-0.5 hover:border-[#0c6b98] transition-colors"
            >
              <span className="text-[11px] font-medium text-[#64748b]">Buyer</span>
              <span className="text-[14px] font-semibold text-[#0f172a]">
                {pendingOffers.length} Minta
              </span>
              <span className="text-[11px] font-medium text-[#0c6b98] truncate">
                {pendingOffers[0] ? `${pendingOffers[0].allocatedKg} kg ${pendingOffers[0].species}` : 'Lihat Pasar'}
              </span>
            </Link>

            <Link
              href="/mitra/devices"
              className="bg-white border border-[#e2e8f0] rounded-2xl p-3 flex flex-col gap-0.5 hover:border-[#0c6b98] transition-colors"
            >
              <span className="text-[11px] font-medium text-[#64748b]">IoT</span>
              <span className="text-[14px] font-semibold text-[#0f172a]">
                {onlineDevices}/{devices.length} On
              </span>
              <span className="text-[11px] font-medium text-[#dc2626] truncate">
                {devices.length - onlineDevices > 0
                  ? `${devices.length - onlineDevices} perhatian`
                  : 'Semua Online'}
              </span>
            </Link>

            <Link
              href="/mitra/reports"
              className="bg-white border border-[#e2e8f0] rounded-2xl p-3 flex flex-col gap-0.5 hover:border-[#0c6b98] transition-colors"
            >
              <span className="text-[11px] font-medium text-[#64748b]">Laporan</span>
              <span className="text-[14px] font-semibold text-[#0f172a]">
                {estRevenueLabel}
              </span>
              <span className="text-[11px] font-medium text-[#0c6b98] flex items-center gap-0.5">
                PDF / XLS <ChevronRight className="size-3" />
              </span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
