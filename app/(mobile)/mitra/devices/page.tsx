'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { ChevronLeft, WifiOff, Cpu, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useMitraStore } from '@/store/useMitraStore';

export default function MitraDevicesPage() {
  const farm = useMitraStore((s) => s.farm);
  const ponds = useMitraStore((s) => s.ponds);
  const devices = useMitraStore((s) => s.devices);
  const calibrateDevice = useMitraStore((s) => s.calibrateDevice);

  const onlineCount = useMemo(
    () => devices.filter((d) => d.status === 'Online').length,
    [devices]
  );

  const issueDevices = useMemo(
    () => devices.filter((d) => d.status !== 'Online'),
    [devices]
  );

  const activeDevices = useMemo(
    () => devices.filter((d) => d.status === 'Online'),
    [devices]
  );

  const gatewayDevice = useMemo(
    () => devices.find((d) => d.type === 'Gateway LoRa') ?? null,
    [devices]
  );

  const handleCalibrateOrReport = async (deviceId: string, name: string) => {
    try {
      await calibrateDevice(deviceId);
      toast.success(`Kalibrasi & pengecekan ${name} dikirim`, {
        description: 'Status perangkat disinkronkan dengan database.',
      });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Gagal mengirim laporan kalibrasi'
      );
    }
  };

  const gridColsClass =
    ponds.length <= 1
      ? 'grid-cols-1'
      : ponds.length === 2
      ? 'grid-cols-2'
      : 'grid-cols-3';

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen pb-8">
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
          Perangkat &amp; Sensor
        </h1>
        <div className="col-span-2" />
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 flex flex-col gap-4">
        {/* Section - Peta Skematik Kolam & Sensor */}
        <section className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-[10px]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[14px] font-semibold leading-[20px] text-[#0f172a]">
              Peta {farm.name}
            </h2>
            <span className="bg-[#e6f7f4] px-[10px] py-[2px] rounded-full inline-flex items-center gap-1.5 text-[11px] font-medium text-[#0f172a]">
              <span className="size-[6px] rounded-full bg-[#0d9488]" />
              <span>
                {onlineCount}/{devices.length} Online
              </span>
            </span>
          </div>

          <div className="bg-[#f1f5f9] border border-[#e8eef3] rounded-[14px] p-[11px]">
            <div className="flex gap-[6px] items-stretch">
              <div className={`flex-1 grid ${gridColsClass} gap-[6px] min-w-0`}>
                {ponds.map((pond) => {
                  const isCrit = pond.status === 'Kritis';
                  const pondDevice = devices.find(
                    (d) => d.pondId === pond.id && d.type !== 'Gateway LoRa'
                  );
                  return (
                    <Link
                      key={pond.id}
                      href={`/mitra/ponds/${pond.id}`}
                      className={`min-h-[68px] rounded-[10px] p-2.5 flex flex-col justify-between transition-colors ${
                        isCrit
                          ? 'bg-[#fef2f2] border-[1.5px] border-[#dc2626]'
                          : 'bg-white border border-[#e8eef3] hover:border-[#0c6b98]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[12px] font-semibold leading-[16px] text-[#0f172a] truncate">
                          {pond.name}
                        </span>
                        <span
                          className={`size-[7px] rounded-full shrink-0 ${
                            isCrit ? 'bg-[#dc2626]' : 'bg-[#0d9488]'
                          }`}
                        />
                      </div>
                      <span
                        className={`text-[10px] leading-[13px] truncate ${
                          isCrit
                            ? 'font-semibold text-[#dc2626]'
                            : 'font-medium text-[#64748b]'
                        }`}
                      >
                        {pondDevice?.id ?? pond.sensor?.sourceType ?? 'IoT Node'} •{' '}
                        {pond.species}
                      </span>
                    </Link>
                  );
                })}
              </div>

              {gatewayDevice && (
                <div className="w-[84px] rounded-[10px] bg-[#ecfdf5] border border-[#0d9488] px-[9px] py-2.5 flex flex-col justify-between shrink-0">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold leading-[14px] text-[#00629b]">
                        Gateway
                      </span>
                      <span
                        className={`size-[7px] rounded-full shrink-0 ${
                          gatewayDevice.status === 'Online'
                            ? 'bg-[#0d9488]'
                            : 'bg-[#dc2626]'
                        }`}
                      />
                    </div>
                    <span className="text-[10px] font-medium leading-[13px] text-[#64748b]">
                      LoRa Hub
                    </span>
                  </div>

                  <div className="flex flex-col gap-0.5 text-[10px] font-medium leading-[13px]">
                    <span className="text-[#0d9488]">{gatewayDevice.status}</span>
                    <span className="text-[#64748b] truncate">{gatewayDevice.id}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Section - Perlu Pengecekan */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
              Perlu Pengecekan
            </h2>
            <span
              className={`px-[10px] py-[2px] rounded-full inline-flex items-center gap-1 text-[11px] font-medium text-[#0f172a] ${
                issueDevices.length > 0 ? 'bg-[#fee2e2]' : 'bg-[#e6f7f4]'
              }`}
            >
              <span
                className={`size-[6px] rounded-full ${
                  issueDevices.length > 0 ? 'bg-[#dc2626]' : 'bg-[#0d9488]'
                }`}
              />
              <span>{issueDevices.length} Bermasalah</span>
            </span>
          </div>

          {issueDevices.length > 0 ? (
            issueDevices.map((dev) => (
              <article
                key={dev.id}
                className="bg-white border border-[#e2e8f0] rounded-[16px] p-[13px] flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-[10px] min-w-0">
                    <div className="size-[36px] rounded-full bg-[#fee2e2] text-[#dc2626] flex items-center justify-center shrink-0">
                      <WifiOff className="size-[18px]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                        {dev.id} • {dev.pondName}
                      </p>
                      <p className="text-[11px] font-medium leading-[16px] text-[#64748b] truncate">
                        {dev.lastPingText} • Baterai {dev.batteryPct}%
                      </p>
                    </div>
                  </div>

                  <span className="bg-[#fee2e2] px-2 py-[2px] rounded-full text-[11px] font-medium text-[#0f172a] shrink-0">
                    {dev.status}
                  </span>
                </div>

                <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                  Data terhenti atau perlu kalibrasi — periksa koneksi sensor di lokasi kolam.
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCalibrateOrReport(dev.id, dev.name)}
                    className="bg-[#0c6b98] hover:bg-[#09557a] h-[40px] rounded-full text-white text-[11px] font-medium flex items-center justify-center cursor-pointer transition-colors"
                  >
                    Kalibrasi Ulang
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toast.info('Membuka kontak teknisi lapangan Fiscycle...')
                    }
                    className="bg-white border border-[#e2e8f0] hover:bg-[#f8fafc] h-[40px] rounded-full text-[#0f172a] text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <MessageCircle className="size-3.5 text-[#0d9488]" />
                    <span>WhatsApp Tim</span>
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 text-[12px] text-[#64748b]">
              Semua perangkat sensor kolam terpantau aktif tanpa keterlambatan transmisi.
            </div>
          )}
        </section>

        {/* Section - Sensor Aktif */}
        <section className="flex flex-col gap-3">
          <h2 className="text-[16px] font-semibold leading-[22px] text-[#0f172a]">
            Sensor Aktif
          </h2>

          <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
            {activeDevices.map((dev) => (
              <div
                key={dev.id}
                className="p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-[10px] min-w-0">
                  <Cpu className="size-[18px] text-[#0d9488] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold leading-[20px] text-[#0f172a] truncate">
                      {dev.id} • {dev.pondName}
                    </p>
                    <p className="text-[11px] font-medium leading-[16px] text-[#64748b]">
                      {dev.name} • {dev.lastPingText} • Baterai {dev.batteryPct}%
                    </p>
                  </div>
                </div>
                <span className="bg-[#e6f7f4] px-2 py-[2px] rounded-full text-[11px] font-medium text-[#0f172a] shrink-0">
                  Online
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
