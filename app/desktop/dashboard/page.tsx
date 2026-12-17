'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Droplets,
  Package,
  Recycle,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import ExpoAiFleetRadar from '@/components/ai/ExpoAiFleetRadar';
import { isSeededDemoAccount } from '@/lib/seededAccount';
import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatReading, formatWeightKg } from '@/lib/format';

export default function DesktopDashboardPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const { farm, ponds, tasks, devices, bsfBatches, allocationOffers, loadSensorPonds, resolvePondAlert, toggleTaskCompleted } =
    useMitraStore();
  const isSeededDemo = isSeededDemoAccount(currentUser);
  const contributions = useWastePointStore((s) => s.contributions);

  const criticalPonds = ponds.filter((p) => p.status === 'Kritis' || p.status === 'Perhatian');
  const onlineDevices = devices.filter((d) => d.status === 'Online').length;
  const totalBiomassKg = ponds.reduce((s, p) => s + (p.harvest.estimatedBiomassKg || 0), 0);
  const totalBsfKg = bsfBatches.reduce((s, b) => s + b.estimatedMaggotYieldKg, 0);
  const totalWasteKg = contributions
    .filter((c) => c.status === 'Diterima')
    .reduce((s, c) => s + (c.actualKg || c.estimatedKg), 0);
  const pendingOffers = allocationOffers.filter((o) => o.status === 'Ditawarkan');

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title={`Beranda Operasional · ${farm.name || 'Tambak Mitra'}`}
        subtitle={`${farm.city || 'Indonesia'} · ID Mitra ${farm.partnerToken || '-'} · Sinkronisasi ${farm.sensorLastSyncedText || 'Live'}`}
      />

      <div className="p-6 max-w-[1400px] mx-auto space-y-6">
        {/* KPI Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[12px] text-[#64748b] font-semibold">
              <span>Kolam Termonitor</span>
              <Droplets className="size-4 text-[#00629b]" />
            </div>
            <p className="text-[26px] font-extrabold text-[#173251]">{ponds.length}</p>
            <p className="text-[11px] text-[#0d9488] font-medium">
              {ponds.filter((p) => p.status === 'Baik').length} kondisi Baik · {criticalPonds.length} perlu perhatian
            </p>
          </div>

          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[12px] text-[#64748b] font-semibold">
              <span>Estimasi Biomassa</span>
              <TrendingUp className="size-4 text-[#0d9488]" />
            </div>
            <p className="text-[26px] font-extrabold text-[#173251]">{formatWeightKg(totalBiomassKg)}</p>
            <p className="text-[11px] text-[#64748b]">
              {pendingOffers.length} permintaan kontrak B2B aktif
            </p>
          </div>

          <div className="bg-[#e6f7f4] border border-[#99f6e4] rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[12px] text-[#0f172a] font-semibold">
              <span>Pakan BSF Sirkular</span>
              <Recycle className="size-4 text-[#0d9488]" />
            </div>
            <p className="text-[26px] font-extrabold text-[#0f172a]">{formatWeightKg(totalBsfKg)}</p>
            <p className="text-[11px] text-[#0d9488] font-medium">
              Dari {formatWeightKg(totalWasteKg)} limbah organik terverifikasi
            </p>
          </div>

          <div className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-1.5">
            <div className="flex items-center justify-between text-[12px] text-[#64748b] font-semibold">
              <span>Perangkat IoT</span>
              <Cpu className="size-4 text-[#00629b]" />
            </div>
            <p className="text-[26px] font-extrabold text-[#173251]">
              {onlineDevices}/{devices.length} Online
            </p>
            <p className="text-[11px] text-[#64748b]">
              Telemetri pH, Suhu, TDS &amp; Kekeruhan real-time
            </p>
          </div>
        </section>

        {isSeededDemo && (
          <ExpoAiFleetRadar
            ponds={ponds}
            variant="desktop"
            onSync={loadSensorPonds}
          />
        )}

        {/* Main 12-Col Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 8-Col: Live Pond Telemetry Grid */}
          <section className="lg:col-span-8 bg-white border border-[#e7eff4] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#173251] flex items-center gap-2">
                <Activity className="size-4 text-[#00629b]" />
                Telemetri Kolam Langsung
              </h2>
              <Link href="/desktop/farms" className="text-[12px] font-semibold text-[#00629b] hover:underline">
                Kelola Semua Kolam →
              </Link>
            </div>

            {ponds.length === 0 ? (
              <p className="text-[13px] text-[#64748b] py-8 text-center">
                Belum ada kolam terdaftar.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ponds.map((pond) => {
                  const isCrit = pond.status === 'Kritis';
                  const isWarn = pond.status === 'Perhatian';
                  return (
                    <div
                      key={pond.id}
                      className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[14px] font-bold text-[#173251]">{pond.name}</p>
                          <p className="text-[11px] text-[#64748b]">
                            {pond.species} · Hari ke-{pond.cycleDay}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            isCrit
                              ? 'bg-[#fee2e2] text-[#dc2626]'
                              : isWarn
                              ? 'bg-[#fef3c7] text-[#d97706]'
                              : 'bg-[#e5f8ef] text-[#14b97c]'
                          }`}
                        >
                          {pond.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 text-center">
                        <div className="bg-white border border-[#e2e8f0] rounded-lg p-1.5">
                          <span className="text-[9px] text-[#64748b] block">pH</span>
                          <span className="text-[12px] font-bold">{formatReading(pond.telemetry.ph, 1)}</span>
                        </div>
                        <div className="bg-white border border-[#e2e8f0] rounded-lg p-1.5">
                          <span className="text-[9px] text-[#64748b] block">Suhu</span>
                          <span className="text-[12px] font-bold">{formatReading(pond.telemetry.temperatureC, 1)}°C</span>
                        </div>
                        <div className="bg-white border border-[#e2e8f0] rounded-lg p-1.5">
                          <span className="text-[9px] text-[#64748b] block">DO</span>
                          <span className="text-[10px] font-bold text-[#64748b]">
                            {pond.telemetry.dissolvedOxygenMgL != null
                              ? formatReading(pond.telemetry.dissolvedOxygenMgL, 1)
                              : 'Belum tersedia'}
                          </span>
                        </div>
                        <div className="bg-white border border-[#e2e8f0] rounded-lg p-1.5">
                          <span className="text-[9px] text-[#64748b] block">NTU</span>
                          <span className="text-[12px] font-bold">{formatReading(pond.telemetry.turbidityNtu, 1)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <Link
                          href={`/desktop/ponds/${pond.id}`}
                          className="text-[11px] font-semibold text-[#00629b] hover:underline"
                        >
                          Detail &amp; Prediksi AI →
                        </Link>
                        {(isCrit || isWarn) && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await resolvePondAlert(pond.id);
                                toast.success(`${pond.name} ditandai ditangani`);
                              } catch {
                                toast.error('Gagal memperbarui status kolam');
                              }
                            }}
                            className="text-[11px] font-semibold text-[#0d9488] hover:underline cursor-pointer"
                          >
                            Tandai Ditangani
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Right 4-Col: Alerts + Daily Tasks + Market */}
          <div className="lg:col-span-4 space-y-4">
            <section className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-[#173251] flex items-center gap-1.5">
                  <AlertTriangle className="size-4 text-[#d97706]" />
                  Peringatan Aktif ({criticalPonds.length})
                </h2>
                <Link href="/desktop/insights" className="text-[11px] font-semibold text-[#00629b]">
                  Semua →
                </Link>
              </div>
              {criticalPonds.length === 0 ? (
                <div className="rounded-xl bg-[#e6f7f4] p-3 text-[12px] text-[#0d9488] font-medium flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>Semua kolam berada dalam kondisi aman.</span>
                </div>
              ) : (
                criticalPonds.slice(0, 3).map((p) => (
                  <Link
                    key={p.id}
                    href={`/desktop/ponds/${p.id}`}
                    className="block rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1 hover:bg-amber-50"
                  >
                    <p className="text-[13px] font-bold text-[#173251]">
                      {p.name} • {p.status}
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      {p.sensor?.issues?.join(' · ') || p.activeInsight?.summary || 'Periksa kualitas air kolam.'}
                    </p>
                  </Link>
                ))
              )}
            </section>

            <section className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-3">
              <h2 className="text-[15px] font-bold text-[#173251]">Tugas Harian Tambak</h2>
              <div className="space-y-2">
                {tasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => toggleTaskCompleted(t.id)}
                    className="w-full text-left rounded-xl border border-[#e2e8f0] p-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer"
                  >
                    <div>
                      <p className={`text-[12px] font-semibold ${t.completed ? 'line-through text-[#8192a5]' : 'text-[#173251]'}`}>
                        {t.title}
                      </p>
                      <p className="text-[10px] text-[#64748b]">
                        {(ponds.find((p) => p.id === t.pondId)?.name || t.pondId)} · {t.scheduledTime}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.completed ? 'bg-[#e5f8ef] text-[#14b97c]' : 'bg-[#fff3df] text-[#f69b23]'
                      }`}
                    >
                      {t.completed ? 'Selesai' : 'Aktif'}
                    </span>
                  </button>
                ))}
              </div>
            </section>

            <section className="bg-white border border-[#e7eff4] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-[#173251] flex items-center gap-1.5">
                  <Package className="size-4 text-[#00629b]" />
                  Permintaan B2B
                </h2>
                <Link href="/desktop/harvest" className="text-[11px] font-semibold text-[#00629b]">
                  Kelola →
                </Link>
              </div>
              <p className="text-[12px] text-[#64748b]">
                {pendingOffers.length > 0
                  ? `${pendingOffers.length} kontrak panen menunggu konfirmasi Anda.`
                  : 'Tidak ada kontrak penawaran baru saat ini.'}
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
