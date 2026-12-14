'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
} from 'lucide-react';
import { MitraHeader } from '@/components/mitra/MitraHeader';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading, formatWeightKg } from '@/lib/format';
import type { PondStatus } from '@/lib/types';

type DetailTab = 'Ringkasan' | 'Kolam' | 'Produksi' | 'Aktivitas';

const STATUS_BADGE: Record<
  PondStatus,
  { bg: string; text: string; dot: string }
> = {
  Baik: { bg: 'bg-[#e5f8ef]', text: 'text-[#14b97c]', dot: 'bg-[#14b97c]' },
  Perhatian: { bg: 'bg-[#fff3df]', text: 'text-[#f69b23]', dot: 'bg-[#f69b23]' },
  Kritis: { bg: 'bg-[#fdebea]', text: 'text-[#f34860]', dot: 'bg-[#f34860]' },
};

export default function MitraFarmDetailPage({
  params,
}: {
  params: Promise<{ farmId: string }>;
}) {
  const { farmId } = use(params);
  const { farm, ponds, tasks, getPondSummaryCounts } = useMitraStore();
  const [activeTab, setActiveTab] = useState<DetailTab>('Ringkasan');

  const pondSummary = getPondSummaryCounts();
  const criticalPond = ponds.find((p) => p.status === 'Kritis');
  const nearestHarvestPond =
    ponds.find((p) => p.harvest.readinessStatus === 'Siap Panen') ||
    ponds.find((p) => p.harvest.readinessStatus === 'Mendekati Panen') ||
    ponds[0];

  const completedTasks = tasks.filter((t) => t.completed).length;
  const totalTasks = tasks.length;

  const farmDisplayName = farm.name || 'Tambak Mitra';
  const farmLocation = `${farm.city || 'Indonesia'}${farm.province ? `, ${farm.province}` : ''}`;
  const isTargetFarm = !farm.id || farmId === farm.id;

  const tabs: DetailTab[] = ['Ringkasan', 'Kolam', 'Produksi', 'Aktivitas'];

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <MitraHeader showGreeting={true} />

      <main className="px-[12px] pt-[16px] pb-[20px] flex flex-col gap-[16px]">
        {/* Breadcrumb */}
        <p className="text-[10px] font-normal text-[#8192a5] leading-[1.4]">
          <Link href="/mitra/farms" className="hover:text-[#00629b]">
            Tambak &amp; Kolam
          </Link>{' '}
          › {farmDisplayName}
        </p>

        {/* Page Heading */}
        <div className="flex flex-col gap-[5px] leading-[1.4]">
          <h1 className="text-[22px] font-bold text-[#173251]">
            {farmDisplayName}
          </h1>
          <p className="text-[11px] font-normal text-[#8192a5]">
            {isTargetFarm ? farmLocation : 'Data tambak'} · ID Mitra {farm.partnerToken || '-'}
          </p>
        </div>

        {/* Hero Imagery */}
        <div className="relative h-[145px] w-full rounded-[6px] overflow-hidden bg-slate-100">
          <Image
            src="/images/desktop-fish-pond.png"
            alt={farmDisplayName}
            fill
            className="object-cover"
            sizes="360px"
          />
        </div>

        {/* Sensor Sync Status */}
        <p className="text-[10px] text-[#8192a5] leading-[1.4] flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-[#14b97c]" />
          <span>Status sinkronisasi: {farm.sensorLastSyncedText || 'Tersinkronisasi'}</span>
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col gap-[8px]">
          <Link
            href="/mitra/ponds"
            className="bg-[#00629b] border border-[#00629b] min-h-[36px] rounded-[6px] px-[10px] py-[8px] flex items-center justify-center text-[11px] font-bold text-white hover:bg-[#005180] transition-colors"
          >
            Lihat Kolam
          </Link>
          <Link
            href="/mitra/onboarding/business"
            className="bg-white border border-[#a9c9db] min-h-[36px] rounded-[6px] px-[10px] py-[8px] flex items-center justify-center text-[11px] font-bold text-[#00629b] hover:bg-[#e2f3fc] transition-colors"
          >
            Edit Tambak
          </Link>
        </div>

        {/* Section Navigation Tabs */}
        <div className="flex flex-wrap gap-[6px]">
          {tabs.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-[9px] py-[8px] rounded-[5px] text-[10px] leading-normal transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#e2f3fc] border border-[#a9c9db] font-bold text-[#00629b]'
                    : 'bg-white border border-[#e7eff4] font-normal text-[#8192a5] hover:text-[#173251]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {activeTab === 'Ringkasan' && (
          <>
            {/* 5 Summary Metrics */}
            <section className="flex flex-col gap-[8px]">
              <div className="grid grid-cols-2 gap-[8px]">
                <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
                  <div className="size-[28px] rounded-full bg-[#e2f3fc] flex items-center justify-center text-[#00629b]">
                    <BarChart3 className="size-[17px]" />
                  </div>
                  <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                    {pondSummary.total}
                  </p>
                  <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                    Total Kolam
                  </p>
                </div>

                <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
                  <div className="size-[28px] rounded-full bg-[#e5f8ef] flex items-center justify-center text-[#14b97c]">
                    <CheckCircle2 className="size-[17px]" />
                  </div>
                  <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                    {pondSummary.baik}
                  </p>
                  <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                    Kondisi Baik
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-[8px]">
                <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
                  <div className="size-[28px] rounded-full bg-[#fff3df] flex items-center justify-center text-[#f69b23]">
                    <AlertTriangle className="size-[17px]" />
                  </div>
                  <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                    {pondSummary.perhatian}
                  </p>
                  <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                    Perlu Perhatian
                  </p>
                </div>

                <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
                  <div className="size-[28px] rounded-full bg-[#fdebea] flex items-center justify-center text-[#f34860]">
                    <AlertCircle className="size-[17px]" />
                  </div>
                  <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                    {pondSummary.kritis}
                  </p>
                  <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                    Kritis
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
                <div className="size-[28px] rounded-full bg-[#e5f8ef] flex items-center justify-center text-[#14b97c]">
                  <CheckCircle2 className="size-[17px]" />
                </div>
                <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                  {completedTasks}/{totalTasks}
                </p>
                <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                  Progres Siklus
                </p>
              </div>
            </section>

            {/* Kolam yang Perlu Ditangani */}
            {criticalPond ? (
              <section className="bg-[#fdebea] rounded-[10px] p-[12px] flex flex-col gap-[12px]">
                <div className="flex flex-col gap-[4px] leading-[1.4]">
                  <h2 className="text-[14px] font-bold text-[#173251]">
                    Kolam yang Perlu Ditangani
                  </h2>
                  <Link
                    href="/mitra/ponds"
                    className="text-[10px] text-[#00629b] hover:underline"
                  >
                    Lihat Semua →
                  </Link>
                </div>

                <div className="bg-white border border-[#e7eff4] rounded-[7px] p-[10px] flex flex-col gap-[9px]">
                  <div className="flex items-center gap-[10px]">
                    <div className="relative h-[58px] w-[60px] shrink-0 rounded-[6px] overflow-hidden bg-slate-100">
                      <Image
                        src="/images/desktop-fish-pond1.png"
                        alt={criticalPond.name}
                        fill
                        className="object-cover"
                        sizes="60px"
                      />
                    </div>
                    <div className="flex flex-col gap-[4px]">
                      <p className="text-[12px] font-bold text-[#173251] leading-[1.4]">
                        {criticalPond.name}
                      </p>
                      <span className="inline-flex w-fit items-center gap-[4px] px-[7px] py-[4px] rounded-[4px] bg-[#fdebea] text-[#f34860] text-[10px] font-semibold">
                        <span className="size-[4px] rounded-full bg-[#f34860]" />
                        Kritis
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#173251] leading-[1.4]">
                    {criticalPond.activeInsight?.parameterLabel ||
                      'Kadar oksigen air rendah'}
                  </p>
                </div>

                <div className="flex flex-col gap-[2px]">
                  <p className="text-[10px] text-[#8192a5] leading-[1.4]">
                    Oksigen terlarut (DO)
                  </p>
                  <p className="text-[26px] font-bold text-[#f34860] leading-[1.4]">
                    {criticalPond.telemetry.dissolvedOxygenMgL != null
                      ? `${formatReading(criticalPond.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                      : 'Belum tersedia'}
                  </p>
                  <p className="text-[11px] text-[#173251] leading-[1.4]">
                    {criticalPond.activeInsight?.recommendedActions[0] ||
                      'Periksa sirkulasi air dan kualitas air kolam segera.'}
                  </p>
                </div>

                <Link
                  href={`/mitra/ponds/${criticalPond.id}`}
                  className="bg-[#00629b] border border-[#00629b] min-h-[36px] rounded-[6px] px-[10px] py-[8px] flex items-center justify-center text-[11px] font-bold text-white hover:bg-[#005180] transition-colors"
                >
                  Lihat Analisis
                </Link>
              </section>
            ) : (
              <section className="bg-[#e5f8ef] rounded-[10px] p-[12px] flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-bold text-[#173251]">
                    Semua Kolam Kondisi Aman
                  </p>
                  <p className="text-[11px] text-[#14b97c]">
                    Tidak ada anomali kualitas air kritis saat ini.
                  </p>
                </div>
                <CheckCircle2 className="size-6 text-[#14b97c]" />
              </section>
            )}

            {/* Panen Terdekat */}
            {nearestHarvestPond && (
              <section className="bg-white rounded-[10px] p-[12px] flex flex-col gap-[12px]">
                <div className="flex flex-col gap-[4px] leading-[1.4]">
                  <h2 className="text-[14px] font-bold text-[#173251]">
                    Panen Terdekat
                  </h2>
                  <Link
                    href="/mitra/harvest"
                    className="text-[10px] text-[#00629b] hover:underline"
                  >
                    Lihat Semua →
                  </Link>
                </div>

                <div className="relative h-[100px] w-full rounded-[6px] overflow-hidden bg-slate-100">
                  <Image
                    src="/images/desktop-fish-pond2.png"
                    alt={nearestHarvestPond.name}
                    fill
                    className="object-cover"
                    sizes="360px"
                  />
                </div>

                <div className="flex flex-col gap-[3px] leading-[1.4]">
                  <p className="text-[14px] font-bold text-[#173251]">
                    {nearestHarvestPond.name}
                  </p>
                  <p className="text-[11px] text-[#173251]">
                    {nearestHarvestPond.species}
                  </p>
                  <p className="text-[13px] font-bold text-[#173251]">
                    {nearestHarvestPond.harvest.windowStart} – {nearestHarvestPond.harvest.windowEnd}
                  </p>
                  <p className="text-[11px] text-[#8192a5]">
                    Estimasi panen:{' '}
                    {formatWeightKg(
                      nearestHarvestPond.harvest.estimatedBiomassKg
                    )}
                  </p>
                </div>

                <div className="flex items-start">
                  <span className="inline-flex items-center gap-[4px] px-[7px] py-[4px] rounded-[4px] bg-[#fff3df] text-[#f69b23] text-[10px] font-semibold">
                    <span className="size-[4px] rounded-full bg-[#f69b23]" />
                    {nearestHarvestPond.harvest.readinessStatus}
                  </span>
                </div>

                <Link
                  href="/mitra/harvest"
                  className="bg-[#00629b] border border-[#00629b] min-h-[36px] rounded-[6px] px-[10px] py-[8px] flex items-center justify-center text-[11px] font-bold text-white hover:bg-[#005180] transition-colors"
                >
                  Lihat Rencana Panen
                </Link>
              </section>
            )}

            {/* Aktivitas Terbaru */}
            <section className="bg-white rounded-[10px] p-[12px] flex flex-col gap-[12px]">
              <div className="flex items-center justify-between leading-[1.4]">
                <h2 className="text-[14px] font-bold text-[#173251]">
                  Aktivitas Terbaru
                </h2>
                <Link
                  href="/mitra/insights"
                  className="text-[10px] text-[#00629b] hover:underline"
                >
                  →
                </Link>
              </div>

              {tasks.slice(0, 3).map((t) => (
                <div
                  key={t.id}
                  className="bg-white border border-[#e7eff4] rounded-[7px] p-[10px] flex flex-col gap-[4px] leading-[1.4]"
                >
                  <p className="text-[12px] font-bold text-[#173251]">
                    {t.title}
                  </p>
                  <p className="text-[10px] text-[#8192a5]">
                    {(ponds.find((p) => p.id === t.pondId)?.name || t.pondId)} ·{' '}
                    {t.completed ? 'Selesai' : t.scheduledTime}
                  </p>
                </div>
              ))}
            </section>
          </>
        )}

        {activeTab === 'Kolam' && (
          <section className="flex flex-col gap-[10px]">
            {ponds.map((p) => {
              const badge = STATUS_BADGE[p.status];
              return (
                <Link
                  key={p.id}
                  href={`/mitra/ponds/${p.id}`}
                  className="bg-white border border-[#e7eff4] rounded-[8px] p-[12px] flex flex-col gap-[8px] hover:border-[#a9c9db] transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-bold text-[#173251]">
                        {p.name}
                      </p>
                      <p className="text-[10px] text-[#8192a5]">
                        {p.species} · Hari ke-{p.cycleDay}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-[4px] px-[7px] py-[4px] rounded-[4px] text-[10px] font-semibold ${badge.bg} ${badge.text}`}
                    >
                      <span className={`size-[4px] rounded-full ${badge.dot}`} />
                      {p.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-[10px] pt-2 border-t border-[#e7eff4]">
                    <div>
                      <span className="text-[#8192a5] block">pH</span>
                      <span className="font-bold text-[#173251]">
                        {formatReading(p.telemetry.ph, 1)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8192a5] block">Suhu</span>
                      <span className="font-bold text-[#173251]">
                        {formatReading(p.telemetry.temperatureC, 1)} °C
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8192a5] block">DO</span>
                      <span
                        className={`font-bold ${
                          p.telemetry.dissolvedOxygenMgL != null && p.telemetry.dissolvedOxygenMgL < 4
                            ? 'text-[#f34860]'
                            : 'text-[#173251]'
                        }`}
                      >
                        {p.telemetry.dissolvedOxygenMgL != null
                          ? `${formatReading(p.telemetry.dissolvedOxygenMgL, 1)} mg/L`
                          : 'Belum tersedia'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#8192a5] block">Biomassa</span>
                      <span className="font-bold text-[#00629b]">
                        {p.harvest.estimatedBiomassKg} kg
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </section>
        )}

        {activeTab === 'Produksi' && (
          <section className="bg-white rounded-[10px] p-[12px] flex flex-col gap-[10px]">
            <h2 className="text-[14px] font-bold text-[#173251]">
              Ringkasan Produksi {farmDisplayName}
            </h2>
            <p className="text-[11px] text-[#8192a5]">
              Total estimasi biomassa hidup saat ini:{' '}
              <strong className="text-[#173251]">
                {formatWeightKg(
                  ponds.reduce(
                    (acc, p) => acc + p.harvest.estimatedBiomassKg,
                    0
                  )
                )}
              </strong>
            </p>
            <Link
              href="/mitra/production"
              className="bg-[#00629b] text-white font-bold text-[11px] min-h-[36px] rounded-[6px] flex items-center justify-center"
            >
              Buka Ringkasan Produksi Lengkap
            </Link>
          </section>
        )}

        {activeTab === 'Aktivitas' && (
          <section className="bg-white rounded-[10px] p-[12px] flex flex-col gap-[8px]">
            <h2 className="text-[14px] font-bold text-[#173251]">
              Tugas &amp; Aktivitas Tambak
            </h2>
            {tasks.map((t) => (
              <div
                key={t.id}
                className="border border-[#e7eff4] rounded-[7px] p-[10px] flex items-center justify-between"
              >
                <div>
                  <p className="text-[12px] font-bold text-[#173251]">
                    {t.title}
                  </p>
                  <p className="text-[10px] text-[#8192a5]">
                    {(ponds.find((p) => p.id === t.pondId)?.name || t.pondId)} · {t.scheduledTime}
                  </p>
                </div>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                    t.completed
                      ? 'bg-[#e5f8ef] text-[#14b97c]'
                      : 'bg-[#fff3df] text-[#f69b23]'
                  }`}
                >
                  {t.completed ? 'Selesai' : 'Menunggu'}
                </span>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
