'use client';

import React from 'react';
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
import type { PondStatus } from '@/lib/types';

interface FarmCardItem {
  id: string;
  name: string;
  location: string;
  status: PondStatus;
  pondCount: number;
  onlineDevices: number;
  totalDevices: number;
  updatedText: string;
  imageSrc: string;
  harvestPondName: string;
  harvestWindow: string;
  harvestSpec: string;
}

const STATUS_STYLE: Record<
  PondStatus,
  { bg: string; text: string; dot: string }
> = {
  Baik: { bg: 'bg-[#e5f8ef]', text: 'text-[#14b97c]', dot: 'bg-[#14b97c]' },
  Perhatian: { bg: 'bg-[#fff3df]', text: 'text-[#f69b23]', dot: 'bg-[#f69b23]' },
  Kritis: { bg: 'bg-[#fdebea]', text: 'text-[#f34860]', dot: 'bg-[#f34860]' },
};

export default function MitraFarmsPage() {
  const { farm, ponds, devices, tasks, getPondSummaryCounts } = useMitraStore();
  const pondSummary = getPondSummaryCounts();
  const onlineCount = devices.filter((d) => d.status === 'Online').length;

  const primaryFarmStatus: PondStatus =
    pondSummary.kritis > 0
      ? 'Kritis'
      : pondSummary.perhatian > 0
      ? 'Perhatian'
      : 'Baik';

  const nearestPond =
    ponds.find((p) => p.harvest.readinessStatus === 'Siap Panen') ||
    ponds.find((p) => p.harvest.readinessStatus === 'Mendekati Panen') ||
    ponds[0];

  const farmsList: FarmCardItem[] = farm.id
    ? [
        {
          id: farm.id,
          name: farm.name || 'Tambak Mitra',
          location: `${farm.city || 'Indonesia'}${farm.province ? `, ${farm.province}` : ''}`,
          status: primaryFarmStatus,
          pondCount: ponds.length,
          onlineDevices: onlineCount,
          totalDevices: devices.length,
          updatedText: farm.sensorLastSyncedText || 'Tersinkronisasi',
          imageSrc: '/images/desktop-fish-pond.png',
          harvestPondName: nearestPond ? `Panen terdekat · ${nearestPond.name}` : 'Belum ada jadwal panen',
          harvestWindow: nearestPond ? `${nearestPond.harvest.windowStart} – ${nearestPond.harvest.windowEnd}` : '-',
          harvestSpec: nearestPond ? `${nearestPond.species} · ${nearestPond.harvest.avgWeightG} g` : '-',
        },
      ]
    : [];

  const countByStatus = {
    total: farmsList.length,
    baik: farmsList.filter((f) => f.status === 'Baik').length,
    perhatian: farmsList.filter((f) => f.status === 'Perhatian').length,
    kritis: farmsList.filter((f) => f.status === 'Kritis').length,
  };

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <MitraHeader showGreeting={true} />

      <main className="px-[12px] pt-[16px] pb-[20px] flex flex-col gap-[16px]">
        {/* Breadcrumb */}
        <p className="text-[10px] font-normal text-[#8192a5] leading-[1.4]">
          Tambak &amp; Kolam
        </p>

        {/* Page Heading */}
        <div className="flex flex-col gap-[5px] leading-[1.4]">
          <h1 className="text-[22px] font-bold text-[#173251]">Tambak Saya</h1>
          <p className="text-[11px] font-normal text-[#8192a5]">
            Kelola semua lokasi tambak yang Anda miliki.
          </p>
        </div>

        {/* Primary Action */}
        <Link
          href="/mitra/onboarding/business"
          className="bg-[#00629b] border border-[#00629b] min-h-[36px] rounded-[6px] px-[10px] py-[8px] flex items-center justify-center text-[11px] font-bold text-white hover:bg-[#005180] transition-colors"
        >
          + Tambah Tambak
        </Link>

        {/* 2x2 Summary Metrics */}
        <section className="flex flex-col gap-[8px]" aria-label="Ringkasan Tambak">
          <div className="grid grid-cols-2 gap-[8px]">
            <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
              <div className="size-[28px] rounded-full bg-[#e2f3fc] flex items-center justify-center text-[#00629b]">
                <BarChart3 className="size-[17px]" />
              </div>
              <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                {countByStatus.total}
              </p>
              <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                Total Tambak
              </p>
            </div>

            <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
              <div className="size-[28px] rounded-full bg-[#e5f8ef] flex items-center justify-center text-[#14b97c]">
                <CheckCircle2 className="size-[17px]" />
              </div>
              <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                {countByStatus.baik}
              </p>
              <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                Baik
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-[8px]">
            <div className="bg-white rounded-[8px] p-[12px] flex flex-col gap-[4px]">
              <div className="size-[28px] rounded-full bg-[#fff3df] flex items-center justify-center text-[#f69b23]">
                <AlertTriangle className="size-[17px]" />
              </div>
              <p className="text-[21px] font-bold text-[#173251] leading-[1.4]">
                {countByStatus.perhatian}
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
                {countByStatus.kritis}
              </p>
              <p className="text-[10px] font-bold text-[#173251] leading-[1.4]">
                Kritis
              </p>
            </div>
          </div>
        </section>

        {/* Farm Information Cards */}
        {farmsList.map((item) => {
          const badge = STATUS_STYLE[item.status];
          const allOnline = item.onlineDevices === item.totalDevices;

          return (
            <section
              key={item.id}
              className="bg-white rounded-[10px] p-[12px] flex flex-col gap-[12px]"
            >
              <div className="relative h-[136px] w-full rounded-[6px] overflow-hidden bg-slate-100">
                <Image
                  src={item.imageSrc}
                  alt={item.name}
                  fill
                  className="object-cover"
                  sizes="360px"
                />
              </div>

              <div className="flex flex-col gap-[4px]">
                <h2 className="text-[16px] font-bold text-[#173251] leading-[1.4]">
                  {item.name}
                </h2>
                <p className="text-[10px] font-normal text-[#8192a5] leading-[1.4]">
                  {item.location}
                </p>
              </div>

              <div className="flex items-start">
                <span
                  className={`inline-flex items-center gap-[4px] px-[7px] py-[4px] rounded-[4px] text-[10px] font-semibold ${badge.bg} ${badge.text}`}
                >
                  <span className={`size-[4px] rounded-full ${badge.dot}`} />
                  {item.status}
                </span>
              </div>

              <p className="text-[11px] font-normal text-[#173251] leading-[1.4]">
                {item.pondCount} kolam
              </p>

              <p
                className={`text-[10px] font-normal leading-[1.4] ${
                  allOnline ? 'text-[#14b97c]' : 'text-[#f34860]'
                }`}
              >
                {item.onlineDevices} dari {item.totalDevices} perangkat online
              </p>

              <div className="flex items-center justify-between text-[11px] leading-[1.4]">
                <span className="text-[#8192a5]">Data diperbarui</span>
                <span className="font-semibold text-[#173251]">
                  {item.updatedText}
                </span>
              </div>

              {/* Inner Nearest Harvest Card */}
              <div className="bg-white border border-[#e7eff4] rounded-[7px] p-[10px] flex flex-col gap-[9px]">
                <div className="flex items-center gap-[10px]">
                  <div className="relative h-[58px] w-[60px] shrink-0 rounded-[6px] overflow-hidden bg-slate-100">
                    <Image
                      src="/images/desktop-fish-pond1.png"
                      alt={item.harvestPondName}
                      fill
                      className="object-cover"
                      sizes="60px"
                    />
                  </div>
                  <div className="flex flex-col gap-[4px] leading-[1.4]">
                    <p className="text-[12px] font-bold text-[#173251]">
                      {item.harvestPondName}
                    </p>
                    <p className="text-[10px] text-[#8192a5]">
                      {item.harvestWindow}
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-[#173251] leading-[1.4]">
                  {item.harvestSpec}
                </p>
              </div>

              <Link
                href={`/mitra/farms/${item.id}`}
                className="bg-[#00629b] border border-[#00629b] min-h-[36px] rounded-[6px] px-[10px] py-[8px] flex items-center justify-center text-[11px] font-bold text-white hover:bg-[#005180] transition-colors"
              >
                Lihat Tambak
              </Link>
            </section>
          );
        })}

        {/* Ringkasan Kondisi Tambak */}
        <section className="bg-white rounded-[10px] p-[12px] flex flex-col gap-[12px]">
          <div className="flex flex-col gap-[4px] leading-[1.4]">
            <h2 className="text-[14px] font-bold text-[#173251]">
              Ringkasan Kondisi Tambak
            </h2>
            <Link
              href="/mitra/reports"
              className="text-[10px] font-normal text-[#00629b] hover:underline"
            >
              Lihat Laporan →
            </Link>
          </div>

          {farmsList.map((item) => {
            const badge = STATUS_STYLE[item.status];
            return (
              <div
                key={`summary-${item.id}`}
                className="bg-white border border-[#e7eff4] rounded-[7px] p-[10px] flex flex-col gap-[9px]"
              >
                <div className="flex flex-col gap-[4px]">
                  <p className="text-[12px] font-bold text-[#173251] leading-[1.4]">
                    {item.name}
                  </p>
                  <div className="flex items-start">
                    <span
                      className={`inline-flex items-center gap-[4px] px-[7px] py-[4px] rounded-[4px] text-[10px] font-semibold ${badge.bg} ${badge.text}`}
                    >
                      <span className={`size-[4px] rounded-full ${badge.dot}`} />
                      {item.status}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-[6px] text-[11px] leading-[1.4]">
                  <div className="flex items-center justify-between">
                    <span className="text-[#8192a5]">Total kolam</span>
                    <span className="font-semibold text-[#173251]">
                      {item.pondCount} kolam
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#8192a5]">Perangkat</span>
                    <span className="font-semibold text-[#173251]">
                      {item.onlineDevices}/{item.totalDevices} online
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          <p className="text-[10px] text-[#8192a5] leading-[1.4]">
            Status mengikuti pembacaan sensor terbaru pada setiap tambak.
          </p>
        </section>

        {/* Aktivitas Terbaru */}
        <section className="bg-white rounded-[10px] p-[12px] flex flex-col gap-[12px]">
          <div className="flex flex-col gap-[4px] leading-[1.4]">
            <h2 className="text-[14px] font-bold text-[#173251]">
              Aktivitas Terbaru
            </h2>
            <Link
              href="/mitra/insights"
              className="text-[10px] font-normal text-[#00629b] hover:underline"
            >
              Lihat Semua →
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
      </main>
    </div>
  );
}
