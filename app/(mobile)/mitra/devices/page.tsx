'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  Radio,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  BatteryCharging,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';

export default function MitraDevicesPage() {
  const { farm, ponds, devices, calibrateDevice } = useMitraStore();
  const [selectedPondFilter, setSelectedPondFilter] = useState<string>('ALL');
  const [calibratingId, setCalibratingId] = useState<string | null>(null);

  const onlineCount = devices.filter((d) => d.status === 'Online').length;

  const handleCalibrate = async (deviceId: string) => {
    setCalibratingId(deviceId);
    try {
      await calibrateDevice(deviceId);
      toast.success(`Perangkat ${deviceId} berhasil dikalibrasi!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengkalibrasi perangkat.');
    } finally {
      setCalibratingId(null);
    }
  };

  const filteredDevices =
    selectedPondFilter === 'ALL'
      ? devices
      : devices.filter((d) => d.pondId === selectedPondFilter);

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-full text-[#0f172a]">
      {/* Header (Figma 437:3085) */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 py-3.5 grid grid-cols-12 items-center sticky top-0 z-30">
        <div className="col-span-2">
          <Link
            href="/mitra/ponds"
            aria-label="Kembali ke Kolam"
            className="size-9 rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <ChevronLeft className="size-5" />
          </Link>
        </div>
        <h1 className="col-span-8 text-center text-[16px] font-semibold text-[#0f172a]">
          Perangkat &amp; Sensor
        </h1>
        <div className="col-span-2" />
      </header>

      <div className="p-4 flex flex-col gap-4">
        {/* Section - Peta Skematik Tambak (Figma 437:3093) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#0f172a]">
              Peta {farm.name || 'Tambak Mitra'}
            </h2>
            <span className="bg-[#e6f7f4] rounded-full px-2.5 py-0.5 inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0f172a]">
              <span className="size-1.5 rounded-full bg-[#0d9488]" />
              {onlineCount}/{devices.length} Online
            </span>
          </div>

          <div className="bg-[#f1f5f9] border border-[#e8eef3] rounded-xl p-2.5 flex flex-col gap-2">
            {/* 3x2 Kolam Schematic Grid */}
            <div className="grid grid-cols-3 gap-1.5">
              {ponds.slice(0, 6).map((p, idx) => {
                const isAlert = p.status === 'Kritis';
                const isWarn = p.status === 'Perhatian';
                const selected = selectedPondFilter === p.id;
                const sensorCode = `#FO-0${idx + 1}`;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setSelectedPondFilter(selected ? 'ALL' : p.id)
                    }
                    className={`h-[60px] rounded-[10px] p-2 flex flex-col justify-between text-left transition-all cursor-pointer ${
                      isAlert
                        ? 'bg-[#fef2f2] border-[1.5px] border-[#dc2626]'
                        : isWarn
                        ? 'bg-[#fef3c7] border border-[#d97706]'
                        : selected
                        ? 'bg-[#ebf5fa] border-[1.5px] border-[#0c6b98]'
                        : 'bg-white border border-[#e8eef3]'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[11px] font-semibold text-[#0f172a] truncate">
                        {p.name}
                      </span>
                      <span
                        className={`size-2 rounded-full ${
                          isAlert
                            ? 'bg-[#dc2626]'
                            : isWarn
                            ? 'bg-[#d97706]'
                            : 'bg-[#0d9488]'
                        }`}
                      />
                    </div>
                    <span
                      className={`text-[10px] font-medium ${
                        isAlert ? 'text-[#dc2626] font-semibold' : 'text-[#64748b]'
                      }`}
                    >
                      {sensorCode}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Biopond BSF Strip */}
            <div className="bg-[#e6f7f4] border border-[#0d9488]/40 rounded-[10px] px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#0f172a]">
                Unit Biopond BSF Aktif
              </span>
              <span className="text-[10px] font-medium text-[#0d9488]">
                Suhu &amp; Kelembapan Aktif
              </span>
            </div>
          </div>

          {selectedPondFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedPondFilter('ALL')}
              className="text-[11px] font-semibold text-[#0c6b98] self-end cursor-pointer"
            >
              Tampilkan Semua Sensor
            </button>
          )}
        </section>

        {/* Device List */}
        <section className="flex flex-col gap-2.5">
          <h2 className="text-[16px] font-semibold text-[#0f172a]">
            Daftar Node &amp; Gateway
          </h2>

          <div className="flex flex-col gap-2.5">
            {filteredDevices.map((dev) => {
              const isOnline = dev.status === 'Online';
              const isOffline = dev.status === 'Offline';

              return (
                <div
                  key={dev.id}
                  className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`size-9 rounded-full flex items-center justify-center shrink-0 ${
                          isOnline
                            ? 'bg-[#e6f7f4] text-[#0d9488]'
                            : isOffline
                            ? 'bg-[#fee2e2] text-[#dc2626]'
                            : 'bg-[#fef3c7] text-[#d97706]'
                        }`}
                      >
                        <Radio className="size-4" />
                      </div>
                      <div>
                        <p className="text-[13.5px] font-semibold text-[#0f172a]">
                          {dev.name}
                        </p>
                        <p className="text-[11px] text-[#64748b]">
                          {dev.pondName} • {dev.id} • Ping {dev.lastPingText}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                        isOnline
                          ? 'bg-[#e6f7f4] text-[#0d9488]'
                          : isOffline
                          ? 'bg-[#fee2e2] text-[#dc2626]'
                          : 'bg-[#fef3c7] text-[#d97706]'
                      }`}
                    >
                      {dev.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#e2e8f0]">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
                      <BatteryCharging className="size-3.5 text-[#0d9488]" />
                      <span>Baterai {dev.batteryPct}%</span>
                    </div>

                    {dev.status !== 'Online' ? (
                      <button
                        type="button"
                        disabled={calibratingId === dev.id}
                        onClick={() => handleCalibrate(dev.id)}
                        className="h-7 px-3 rounded-full bg-[#0c6b98] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {calibratingId === dev.id ? (
                          <RotateCw className="size-3 animate-spin" />
                        ) : (
                          <AlertTriangle className="size-3" />
                        )}
                        <span>
                          {calibratingId === dev.id
                            ? 'Kalibrasi...'
                            : 'Kalibrasi Ulang'}
                        </span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-[#0d9488] inline-flex items-center gap-1">
                        <CheckCircle2 className="size-3.5" />
                        <span>Telemetri Valid</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
