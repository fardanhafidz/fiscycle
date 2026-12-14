'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Fish,
  Recycle,
  ShieldAlert,
  Waves,
  Sparkles,
  RotateCw,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminStore } from '@/store/useAdminStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { formatReading } from '@/lib/format';

type PinFilter = 'semua' | 'tambak' | 'bsf' | 'b2b' | 'b2c';

interface MapPinItem {
  id: string;
  label: string;
  sublabel: string;
  type: Exclude<PinFilter, 'semua'>;
  status: 'Baik' | 'Perhatian' | 'Kritis';
  xPct: number;
  yPct: number;
  telemetryText: string;
  pondId?: string;
}

export default function AdminDashboardPage() {
  const { ponds, farm, devices, bsfBatches, resolvePondAlert } = useMitraStore();
  const { leads, escalations } = useAdminStore();
  const orders = useB2BCartStore((s) => s.orders);
  const contributions = useWastePointStore((s) => s.contributions);

  const [regionFilter, setRegionFilter] = useState('Semua Wilayah');
  const [pinFilter, setPinFilter] = useState<PinFilter>('semua');
  const [selectedPinId, setSelectedPinId] = useState<string>('pin-0');
  const [resolvedAnomalies, setResolvedAnomalies] = useState<string[]>([]);

  const criticalPond =
    ponds.find((p) => p.status === 'Kritis') ||
    ponds.find((p) => p.status === 'Perhatian') ||
    ponds[0];
  const readyPond =
    ponds.find((p) => p.harvest.readinessStatus === 'Siap Panen') ||
    ponds.find((p) => p.harvest.readinessStatus === 'Mendekati Panen') ||
    ponds[0];
  const latestLead = leads.find((l) => l.stage !== 'mitra_aktif') || leads[0];

  const totalWasteDaily = contributions.reduce(
    (acc, c) => acc + (c.actualKg || c.estimatedKg),
    0
  );
  const totalHarvestReadyTon =
    ponds.reduce((acc, p) => acc + (p.harvest?.estimatedBiomassKg || 0), 0) /
    1000;
  const activeFarmsCount = Math.max(
    farm.id ? 1 : 0,
    leads.filter((l) => l.stage === 'mitra_aktif').length
  );
  const openEscCount = escalations.filter(
    (e) => e.status !== 'resolved' && !e.resolutionNote
  ).length;

  const formatPondTelemetry = (p: (typeof ponds)[number] | undefined) => {
    if (!p) return 'Menunggu data sensor';
    const doText =
      p.telemetry.dissolvedOxygenMgL != null
        ? `DO ${formatReading(p.telemetry.dissolvedOxygenMgL, 1)} mg/L`
        : 'DO Belum tersedia';
    return `${doText} • pH ${formatReading(p.telemetry.ph, 1)} • Suhu ${formatReading(
      p.telemetry.temperatureC,
      1
    )}°C • Kekeruhan ${formatReading(p.telemetry.turbidityNtu, 1)} NTU`;
  };

  const b2bOrder = orders.find((o) => o.buyerChannel === 'b2b');
  const b2cContrib = contributions.find((c) => c.contributorRole === 'b2c');
  const alertBatch = bsfBatches.find((b) => b.status === 'Perhatian') || bsfBatches[0];

  const mapPins: MapPinItem[] = [
    ...ponds.slice(0, 2).map((p, idx) => ({
      id: `pin-${idx}`,
      label: `${farm.name || 'Tambak Mitra'} • ${farm.city || 'Indonesia'}`,
      sublabel: p.name,
      type: 'tambak' as const,
      status: p.status,
      xPct: idx === 0 ? 32 : 55,
      yPct: idx === 0 ? 48 : 68,
      telemetryText: formatPondTelemetry(p),
      pondId: p.id,
    })),
    ...(alertBatch
      ? [
          {
            id: 'pin-bsf',
            label: `${alertBatch.name} • Unit Biokonversi`,
            sublabel: alertBatch.id,
            type: 'bsf' as const,
            status: alertBatch.status === 'Perhatian' ? ('Perhatian' as const) : ('Baik' as const),
            xPct: 48,
            yPct: 55,
            telemetryText: `Suhu media ${alertBatch.mediaTempC}°C • Kelembapan ${alertBatch.mediaHumidityPct}% • Input ${alertBatch.organicInputTotalKg} kg`,
          },
        ]
      : []),
    ...(b2bOrder
      ? [
          {
            id: 'pin-b2b',
            label: `${b2bOrder.buyerName} • B2B`,
            sublabel: `Order #${b2bOrder.id}`,
            type: 'b2b' as const,
            status: 'Baik' as const,
            xPct: 24,
            yPct: 30,
            telemetryText: `${b2bOrder.quantityKg} kg ${b2bOrder.species} • ${b2bOrder.status}`,
          },
        ]
      : []),
    ...(b2cContrib
      ? [
          {
            id: 'pin-b2c',
            label: `${b2cContrib.contributorName} • Sirkular`,
            sublabel: b2cContrib.categoryLabel,
            type: 'b2c' as const,
            status: 'Baik' as const,
            xPct: 72,
            yPct: 36,
            telemetryText: `${b2cContrib.actualKg || b2cContrib.estimatedKg} kg • ${b2cContrib.status}`,
          },
        ]
      : []),
  ];

  const visiblePins = mapPins.filter((p) =>
    pinFilter === 'semua' ? true : p.type === pinFilter
  );
  const selectedPin =
    mapPins.find((p) => p.id === selectedPinId) || visiblePins[0] || mapPins[0];

  const anomalies = [
    ...ponds
      .filter((p) => p.status === 'Kritis' || p.status === 'Perhatian')
      .map((p) => ({
        id: `ANM-POND-${p.id}`,
        code: p.status === 'Kritis' ? 'WATER_CRITICAL' : 'WATER_WARNING',
        tone: p.status === 'Kritis' ? ('critical' as const) : ('warning' as const),
        device: p.sensor?.sourceType?.toUpperCase() || p.id,
        title: `${p.name} • ${farm.name || 'Tambak Mitra'}`,
        desc:
          p.activeInsight?.summary ||
          (p.sensor?.issues?.length
            ? p.sensor.issues.join(' · ')
            : formatPondTelemetry(p)),
        pondId: p.id,
      })),
    ...devices
      .filter((d) => d.status !== 'Online')
      .map((d) => ({
        id: `ANM-DEV-${d.id}`,
        code: d.status === 'Offline' ? 'DEVICE_OFFLINE' : 'NEEDS_CALIBRATION',
        tone: 'warning' as const,
        device: `${d.id} • ${d.lastPingText}`,
        title: `${d.name} • ${d.pondName}`,
        desc: `Baterai ${d.batteryPct}% · Periksa konektivitas / kalibrasi sensor`,
        pondId: undefined,
      })),
  ].filter((a) => !resolvedAnomalies.includes(a.id));

  const handleAnomalyAction = async (id: string, actionLabel: string, pondId?: string) => {
    try {
      if (pondId) {
        await resolvePondAlert(pondId);
      }
      setResolvedAnomalies((prev) => [...prev, id]);
      toast.success(`${actionLabel} dijalankan!`, {
        description: `Anomali ${id} telah ditindaklanjuti oleh tim operasi.`,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui status anomali.');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f8fafc] min-h-screen text-[#0f172a]">
      {/* Header - Top Bar (Figma 437:3711) */}
      <header className="bg-white border-b border-[#e2e8f0] px-6 py-3.5 flex items-center justify-between sticky top-0 z-20">
        <div>
          <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
            Control Tower &amp; Monitoring Sistem
          </h1>
          <p className="text-[11px] font-medium text-[#64748b] leading-[16px]">
            {farm.city || 'Indonesia'} • {activeFarmsCount} Tambak • {bsfBatches.length} Unit BSF • {ponds.length} Kolam Terpantau
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            aria-label="Filter Wilayah"
            className="h-9 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] text-[#0f172a] outline-none"
          >
            <option>Semua Wilayah</option>
            {farm.city && <option>{farm.city}</option>}
          </select>

          <div className="h-9 px-4 rounded-full bg-[#e6f7f4] border border-[#0d9488] flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-[#0d9488] animate-pulse" />
            <span className="text-[11px] font-medium text-[#0f172a]">
              Live Stream
            </span>
          </div>
        </div>
      </header>

      <div className="p-6 flex flex-col gap-5">
        {/* Section - Ringkasan Ekosistem (5 KPIs, Figma 437:3728) */}
        <section className="grid grid-cols-5 gap-3">
          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#64748b]">
                Tambak Mitra Aktif
              </span>
              <Waves className="size-4 text-[#0c6b98]" />
            </div>
            <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
              {activeFarmsCount}
            </p>
            <p className="text-[11px] font-medium text-[#0c6b98]">
              {ponds.length} kolam termonitor
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#64748b]">
                Unit BSF Aktif
              </span>
              <Recycle className="size-4 text-[#0d9488]" />
            </div>
            <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
              {bsfBatches.length}
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">
              Batch biokonversi berjalan
            </p>
          </div>

          <div className="bg-[#e6f7f4] rounded-2xl p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#0f172a]">
                Total Sampah Organik
              </span>
              <Recycle className="size-4 text-[#0d9488]" />
            </div>
            <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
              {totalWasteDaily} kg
            </p>
            <p className="text-[11px] font-medium text-[#0f172a]">
              {contributions.length} catatan setoran
            </p>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#64748b]">
                Stok Ikan Siap Panen
              </span>
              <Fish className="size-4 text-[#0c6b98]" />
            </div>
            <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
              {totalHarvestReadyTon.toFixed(2).replace('.', ',')} ton
            </p>
            <p className="text-[11px] font-medium text-[#64748b]">
              Estimasi biomassa kolam aktif
            </p>
          </div>

          <Link
            href="/admin/escalation"
            className="bg-[#fee2e2] border border-[#dc2626] rounded-2xl p-4 flex flex-col gap-1 hover:brightness-98 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#0f172a]">
                Eskalasi Terbuka
              </span>
              <ShieldAlert className="size-4 text-[#dc2626]" />
            </div>
            <p className="text-[28px] font-extrabold leading-[34px] text-[#0f172a]">
              {openEscCount}
            </p>
            <p className="text-[11px] font-medium text-[#0f172a]">
              {openEscCount > 0 ? 'Perlu resolusi SLA' : 'Semua eskalasi selesai'}
            </p>
          </Link>
        </section>

        {/* Center Split: Interactive Multi-Pond Map (7 cols) + IoT QA Anomaly Feed (5 cols) */}
        <div className="grid grid-cols-12 gap-5 items-start">
          {/* 7-col Map */}
          <section className="col-span-7 bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0f172a]">
                  Peta Kolam &amp; Biopond
                </h2>
                <p className="text-[11px] font-medium text-[#64748b]">
                  Klik pin lokasi untuk melihat telemetri sensor &amp; status media BSF
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-medium text-[#64748b]">
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-full bg-[#0d9488]" /> Baik
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-full bg-[#d97706]" /> Perhatian
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="size-2.5 rounded-full bg-[#dc2626]" /> Kritis
                </span>
              </div>
            </div>

            {/* Map Type Filter */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: 'semua', label: 'Semua (5)' },
                  { key: 'tambak', label: 'Tambak Ikan' },
                  { key: 'bsf', label: 'Unit BSF' },
                  { key: 'b2b', label: 'Buyer B2B' },
                  { key: 'b2c', label: 'Drop-off B2C' },
                ] as const
              ).map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setPinFilter(f.key)}
                  className={`h-8 px-3 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                    pinFilter === f.key
                      ? 'bg-[#0c6b98] text-white'
                      : 'bg-[#f8fafc] border border-[#e2e8f0] text-[#0f172a]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Interactive Corridor Canvas */}
            <div className="relative h-[256px] rounded-xl border border-[#e2e8f0] bg-[#ebf5fa] overflow-hidden">
              {/* Subtle corridor grid + river path */}
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 600 260"
                preserveAspectRatio="none"
              >
                <path
                  d="M0 190 Q 150 140 310 175 T 600 120"
                  fill="none"
                  stroke="#bae6fd"
                  strokeWidth="16"
                />
                <path
                  d="M60 40 L 280 120 L 450 90"
                  fill="none"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
              </svg>

              {visiblePins.map((pin) => {
                const isSelected = selectedPin?.id === pin.id;
                const dotColor =
                  pin.status === 'Kritis'
                    ? 'bg-[#dc2626]'
                    : pin.status === 'Perhatian'
                    ? 'bg-[#d97706]'
                    : 'bg-[#0d9488]';
                return (
                  <button
                    key={pin.id}
                    type="button"
                    onClick={() => setSelectedPinId(pin.id)}
                    style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                    className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1.5 rounded-full bg-white border shadow-sm flex items-center gap-1.5 text-[11px] font-semibold cursor-pointer transition-transform ${
                      isSelected
                        ? 'border-[#0c6b98] ring-2 ring-[#0c6b98]/30 scale-105 z-10'
                        : 'border-[#e2e8f0] hover:scale-105'
                    }`}
                  >
                    <span className={`size-2.5 rounded-full ${dotColor}`} />
                    <span className="text-[#0f172a] whitespace-nowrap">
                      {pin.sublabel}
                    </span>
                  </button>
                );
              })}

              <div className="absolute bottom-2.5 right-3 bg-white/90 border border-[#e2e8f0] rounded-full px-2.5 py-0.5 text-[10px] font-medium text-[#64748b] flex items-center gap-1">
                <MapPin className="size-3 text-[#0c6b98]" /> Koridor Surabaya – Lamongan
              </div>
            </div>

            {/* Selected Pin Live Telemetry Card (Figma 437:3812) */}
            {selectedPin && (
              <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-[14px] font-semibold text-[#0f172a] truncate">
                      {selectedPin.label}
                    </p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        selectedPin.status === 'Kritis'
                          ? 'bg-[#fee2e2] text-[#0f172a]'
                          : selectedPin.status === 'Perhatian'
                          ? 'bg-[#fef3c7] text-[#0f172a]'
                          : 'bg-[#e6f7f4] text-[#0f172a]'
                      }`}
                    >
                      {selectedPin.status}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[#64748b] mt-0.5">
                    {selectedPin.telemetryText}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPin.pondId) {
                        resolvePondAlert(selectedPin.pondId);
                      }
                      toast.success(`Sensor ${selectedPin.sublabel} di-reset & sinkron!`);
                    }}
                    className="h-8 px-3 rounded-full bg-white border border-[#e2e8f0] text-[11px] font-medium text-[#0f172a] hover:bg-slate-50 cursor-pointer"
                  >
                    Reset Sensor
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      toast.info(`Pesan WhatsApp dikirim ke PIC ${selectedPin.label}`)
                    }
                    className="h-8 px-3 rounded-full bg-[#0c6b98] text-white text-[11px] font-medium hover:bg-[#09577c] cursor-pointer"
                  >
                    WhatsApp Mitra
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* 5-col Feed Anomali IoT & QA Air (Figma 437:3826) */}
          <section className="col-span-5 bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-semibold text-[#0f172a]">
                Feed Anomali IoT &amp; QA Air
              </h2>
              <span className="bg-[#fee2e2] rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[#0f172a]">
                {anomalies.length} Aktif
              </span>
            </div>

            {anomalies.length === 0 ? (
              <div className="bg-[#e6f7f4] rounded-xl p-4 flex items-center gap-2.5">
                <CheckCircle2 className="size-5 text-[#0d9488]" />
                <span className="text-[12px] font-medium text-[#0f172a]">
                  Seluruh anomali IoT telah ditangani.
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {anomalies.map((anm) => (
                  <article
                    key={anm.id}
                    className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          anm.tone === 'critical'
                            ? 'bg-[#fee2e2] text-[#0f172a]'
                            : 'bg-[#fef3c7] text-[#0f172a]'
                        }`}
                      >
                        {anm.code}
                      </span>
                      <span className="text-[11px] font-medium text-[#64748b]">
                        {anm.device}
                      </span>
                    </div>

                    <div>
                      <p className="text-[14px] font-semibold text-[#0f172a]">
                        {anm.title}
                      </p>
                      <p className="text-[11px] font-medium text-[#64748b]">
                        {anm.desc}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleAnomalyAction(anm.id, 'Reset Sensor', anm.pondId)
                        }
                        className="h-7 px-2.5 rounded-full bg-[#0c6b98] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCw className="size-3" /> Reset / Pulihkan
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          toast.info(`Notifikasi WhatsApp dikirim untuk ${anm.title}`)
                        }
                        className="h-7 px-2.5 rounded-full bg-white border border-[#e2e8f0] text-[#0f172a] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <MessageCircle className="size-3" /> WhatsApp
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Bottom 3-Column AI Early Warning & Matchmaking Queue (Figma 437:3891) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="size-5 text-[#0c6b98]" />
              <h2 className="text-[16px] font-semibold text-[#0f172a]">
                Antrean Peringatan Dini AI dan Matchmaking
              </h2>
            </div>
            <span className="text-[11px] font-medium text-[#64748b]">
              Rekomendasi otomatis lintas tambak &amp; B2B
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span className="text-[#dc2626]">
                    {criticalPond ? `STATUS AIR ${criticalPond.status.toUpperCase()}` : 'STATUS AIR AMAN'}
                  </span>
                  <span className="text-[#64748b]">Telemetry Live</span>
                </div>
                <p className="text-[14px] font-semibold text-[#0f172a] mt-1">
                  {farm.name || 'Tambak Mitra'} • {criticalPond?.name || 'Semua Kolam'}
                </p>
                <p className="text-[11px] text-[#64748b] mt-1">
                  {formatPondTelemetry(criticalPond)}
                </p>
              </div>
              {criticalPond ? (
                <button
                  type="button"
                  onClick={() =>
                    handleAnomalyAction(`EARLY-${criticalPond.id}`, 'Tandai Ditangani', criticalPond.id)
                  }
                  className="h-9 rounded-full bg-[#0c6b98] text-white text-[12px] font-medium cursor-pointer hover:bg-[#09577c]"
                >
                  Tandai Ditangani
                </button>
              ) : (
                <Link
                  href="/admin/farms"
                  className="h-9 rounded-full bg-[#0c6b98] text-white text-[12px] font-medium flex items-center justify-center hover:bg-[#09577c]"
                >
                  Pantau Semua Kolam
                </Link>
              )}
            </div>

            <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span className="text-[#0d9488]">
                    {readyPond?.harvest.readinessStatus || 'SIAP PANEN'}
                  </span>
                  <span className="text-[#64748b]">
                    {readyPond ? `${readyPond.harvest.windowStart}` : '-'}
                  </span>
                </div>
                <p className="text-[14px] font-semibold text-[#0f172a] mt-1">
                  {readyPond ? `${readyPond.name} • ${readyPond.species}` : 'Belum ada kolam panen'}
                </p>
                <p className="text-[11px] text-[#64748b] mt-1">
                  {readyPond
                    ? `Biomassa ${readyPond.harvest.estimatedBiomassKg} kg siap dialokasikan ke pesanan B2B.`
                    : 'Pantau estimasi panen pada menu Orkestrasi Suplai.'}
                </p>
              </div>
              <Link
                href="/admin/supply"
                className="h-9 rounded-full bg-[#0c6b98] text-white text-[12px] font-medium flex items-center justify-center hover:bg-[#09577c]"
              >
                Buka Orkestrasi Suplai
              </Link>
            </div>

            <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3.5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between text-[11px] font-medium">
                  <span className="text-[#0c6b98]">EKSPANSI MITRA</span>
                  <span className="text-[#64748b]">CRM Pipeline</span>
                </div>
                <p className="text-[14px] font-semibold text-[#0f172a] mt-1">
                  {latestLead ? `${latestLead.farmName} • ${latestLead.ownerName}` : 'Belum ada prospek baru'}
                </p>
                <p className="text-[11px] text-[#64748b] mt-1">
                  {latestLead
                    ? `${latestLead.city} · Tahap ${latestLead.stage}${
                        latestLead.issuedPartnerToken ? ` · Token ${latestLead.issuedPartnerToken}` : ''
                      }`
                    : 'Kelola calon mitra tambak dari pipeline CRM.'}
                </p>
              </div>
              <Link
                href="/admin/leads"
                className="h-9 rounded-full bg-white border border-[#e2e8f0] text-[#0f172a] text-[12px] font-medium flex items-center justify-center hover:bg-slate-100"
              >
                Verifikasi di CRM Mitra
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
