'use client';

import React, { useState } from 'react';
import { BatteryCharging, CheckCircle2, Radio, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import DesktopTopBar from '@/components/desktop/DesktopTopBar';
import { useMitraStore } from '@/store/useMitraStore';

export default function DesktopDevicesPage() {
  const { devices, calibrateDevice } = useMitraStore();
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

  return (
    <div className="min-h-screen bg-[#f3f9fc] text-[#173251]">
      <DesktopTopBar
        title="Perangkat & Sensor IoT"
        subtitle={`${onlineCount}/${devices.length} perangkat aktif mengirim telemetri`}
        breadcrumb="Analitik / Perangkat IoT"
      />

      <div className="p-6 max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {devices.map((dev) => (
          <div
            key={dev.id}
            className="bg-white border border-[#e7eff4] rounded-2xl p-4 flex flex-col justify-between gap-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="size-9 rounded-full bg-[#e2f3fc] text-[#00629b] flex items-center justify-center">
                  <Radio className="size-4" />
                </div>
                <div>
                  <p className="text-[14px] font-bold">{dev.name}</p>
                  <p className="text-[11px] text-[#64748b]">
                    {dev.pondName} · {dev.id}
                  </p>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  dev.status === 'Online'
                    ? 'bg-[#e5f8ef] text-[#14b97c]'
                    : dev.status === 'Offline'
                    ? 'bg-[#fee2e2] text-[#dc2626]'
                    : 'bg-[#fff3df] text-[#f69b23]'
                }`}
              >
                {dev.status}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#edf2f7] text-[11px]">
              <span className="inline-flex items-center gap-1 text-[#64748b]">
                <BatteryCharging className="size-3.5 text-[#0d9488]" />
                Baterai {dev.batteryPct}% · Ping {dev.lastPingText}
              </span>
              {dev.status !== 'Online' ? (
                <button
                  type="button"
                  disabled={calibratingId === dev.id}
                  onClick={() => handleCalibrate(dev.id)}
                  className="h-7 px-3 rounded-lg bg-[#00629b] text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCw className={`size-3 ${calibratingId === dev.id ? 'animate-spin' : ''}`} />
                  <span>Kalibrasi</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[#0d9488] font-semibold">
                  <CheckCircle2 className="size-3.5" /> Valid
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
