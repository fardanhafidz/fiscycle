'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  Bell,
  CheckCircle2,
  Circle,
  ChevronRight,
  Cpu,
  Sparkles,
  FileBarChart2,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { useMitraStore } from '@/store/useMitraStore';
import { formatReading, formatWeightKg } from '@/lib/format';

export default function MitraDashboardPage() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const farm = useMitraStore((s) => s.farm);
  const ponds = useMitraStore((s) => s.ponds);
  const tasks = useMitraStore((s) => s.tasks);
  const devices = useMitraStore((s) => s.devices);
  const getPondSummaryCounts = useMitraStore((s) => s.getPondSummaryCounts);
  const resolvePondAlert = useMitraStore((s) => s.resolvePondAlert);
  const toggleTaskCompleted = useMitraStore((s) => s.toggleTaskCompleted);

  const counts = useMemo(() => getPondSummaryCounts(), [getPondSummaryCounts, ponds]);

  const criticalPond = useMemo(
    () => ponds.find((p) => p.status === 'Kritis') ?? null,
    [ponds]
  );

  const warningPond = useMemo(
    () => ponds.find((p) => p.status === 'Perhatian') ?? null,
    [ponds]
  );

  const featuredPond = useMemo(
    () => ponds[0] ?? null,
    [ponds]
  );

  const monitoringTasks = useMemo(
    () => tasks.filter((t) => t.category !== 'Pakan' && t.category !== 'BSF'),
    [tasks]
  );

  const doneTasks = useMemo(
    () => monitoringTasks.filter((t) => t.completed).length,
    [monitoringTasks]
  );

  const onlineDevices = useMemo(
    () => devices.filter((d) => d.status === 'Online').length,
    [devices]
  );

  const totalBiomassKg = useMemo(
    () => ponds.reduce((acc, p) => acc + p.harvest.estimatedBiomassKg, 0),
    [ponds]
  );

  const criticalSparkline = useMemo(() => {
    if (!criticalPond || criticalPond.telemetryHistory.length < 2) return null;
    const pts = criticalPond.telemetryHistory.slice(-7);
    const vals = pts.map((pt) => pt.ph);
    const min = Math.min(...vals, 6.0);
    const max = Math.max(...vals, 9.0);
    const span = Math.max(0.5, max - min);
    const coords = vals.map((v, i) => {
      const x = (i / Math.max(1, vals.length - 1)) * 280;
      const y = 46 - ((v - min) / span) * 34;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });
    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
      .join(' ');
    const areaPath = `${linePath} L 280 54 L 0 54 Z`;
    const last = coords[coords.length - 1];
    return { linePath, areaPath, last };
  }, [criticalPond]);

  const firstName = (currentUser?.name ?? 'Budi Santoso').split(' ')[0];

  const handleResolveAlert = (pondId: string, pondName: string) => {
    resolvePondAlert(pondId);
    toast.success(`Peringatan ${pondName} ditandai ditangani`, {
      description: 'Status kolam diperbarui di database.',
    });
  };

  const featuredTelemetry = featuredPond?.telemetry;
  const featuredSyncLabel = featuredTelemetry?.recordedAt
    ? new Date(featuredTelemetry.recordedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : farm.sensorLastSyncedText;

  return (
    <div className="flex flex-col bg-[#f8fafc] min-h-screen">
      {/* Header - Clean Daylight Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] px-4 pt-[14px] pb-[15px] flex items-center justify-between sticky top-0 z-20">
        <div className="min-w-0">
          <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a] truncate">
            Halo, {firstName}
          </h1>
          <p className="text-[11px] font-medium leading-[16px] text-[#64748b] truncate">
            {farm.name} • {farm.city}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/mitra/insights"
            aria-label="Notifikasi peringatan kritis"
            className="relative size-[36px] rounded-full bg-[#f1f5f9] flex items-center justify-center text-[#0f172a] hover:bg-[#e2e8f0] transition-colors"
          >
            <Bell className="size-5" />
            {(counts.kritis > 0 || counts.perhatian > 0) && (
              <span className="absolute right-[8px] top-[8px] size-[8px] rounded-full bg-[#dc2626] ring-2 ring-white" />
            )}
          </Link>

          <Link
            href="/mitra/profile"
            aria-label="Profil Mitra"
            className="size-[40px] rounded-full border border-[#e2e8f0] bg-[#e6f7f4] text-[#0c6b98] flex items-center justify-center font-bold text-[14px] overflow-hidden shrink-0"
          >
            {firstName.slice(0, 2).toUpperCase()}
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="px-4 pt-4 pb-6 flex flex-col gap-4">
        {/* Section - Monitoring Kualitas Air (Real Hardware Telemetry) */}
        <section className="bg-[#e6f7f4] rounded-[16px] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                Monitoring Kualitas Air
              </p>
              <p className="text-[11px] font-medium leading-[16px] text-[#0f172a]">
                {counts.total} Kolam • {counts.baik} Baik • {counts.perhatian} Perhatian •{' '}
                {counts.kritis} Kritis
              </p>
            </div>

            <Link
              href="/mitra/ponds"
              className="bg-[#0c6b98] hover:bg-[#09557a] h-[36px] px-[14px] rounded-full text-white text-[13px] font-semibold flex items-center justify-center shrink-0 transition-colors"
            >
              <span>Lihat Kolam</span>
            </Link>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] px-3 py-[11px] grid grid-cols-4 gap-2 text-center">
            <div className="flex flex-col">
              <span className="text-[15px] font-bold leading-[20px] text-[#0f172a] tabular-nums">
                {formatReading(featuredTelemetry?.ph, 2)}
              </span>
              <span className="text-[11px] leading-[14px] text-[#64748b]">pH Air</span>
            </div>

            <div className="flex flex-col">
              <span className="text-[15px] font-bold leading-[20px] text-[#0d9488] tabular-nums">
                {featuredTelemetry?.temperatureC != null
                  ? `${formatReading(featuredTelemetry.temperatureC, 1)}°C`
                  : '—'}
              </span>
              <span className="text-[11px] leading-[14px] text-[#64748b]">Suhu</span>
            </div>

            <div className="flex flex-col">
              <span className="text-[15px] font-bold leading-[20px] text-[#0c6b98] tabular-nums">
                {formatReading(featuredTelemetry?.turbidityNtu, 1)}
              </span>
              <span className="text-[11px] leading-[14px] text-[#64748b]">NTU</span>
            </div>

            <div className="flex flex-col">
              <span className="text-[15px] font-bold leading-[20px] text-[#0f172a] tabular-nums">
                {featuredTelemetry?.tdsPpm != null
                  ? Math.round(featuredTelemetry.tdsPpm)
                  : '—'}
              </span>
              <span className="text-[11px] leading-[14px] text-[#64748b]">TDS</span>
            </div>
          </div>
        </section>

        {/* Perlu Ditangani Sekarang */}
        <section className="flex flex-col gap-[10px]">
          <div className="flex items-center justify-between">
            <h2 className="text-[16px] font-bold leading-[22px] text-[#0f172a]">
              Perlu Ditangani Sekarang
            </h2>
            <Link
              href="/mitra/insights"
              className="text-[13px] font-semibold text-[#0c6b98] flex items-center gap-0.5"
            >
              <span>Lihat Semua</span>
              <ChevronRight className="size-4" />
            </Link>
          </div>

          {criticalPond ? (
            <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="bg-[#fef2f2] border border-[#fecaca] text-[#dc2626] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide shrink-0">
                    KRITIS
                  </span>
                  <span className="text-[11px] font-medium text-[#64748b] truncate">
                    {criticalPond.name} • pH {formatReading(criticalPond.telemetry.ph, 2)}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#64748b] tabular-nums shrink-0">
                  {onlineDevices}/{devices.length} aktif
                </span>
              </div>

              <div>
                <h3 className="text-[15px] font-bold text-[#0f172a]">
                  {criticalPond.activeInsight?.title ??
                    `${criticalPond.name} • Anomali Kualitas Air`}
                </h3>
                <p className="text-[12px] font-medium text-[#dc2626] mt-0.5">
                  {criticalPond.activeInsight?.summary ??
                    (criticalPond.sensor?.issues.length
                      ? criticalPond.sensor.issues.join(' • ')
                      : `pH ${formatReading(criticalPond.telemetry.ph, 2)} • Suhu ${
                          criticalPond.telemetry.temperatureC != null
                            ? `${formatReading(criticalPond.telemetry.temperatureC, 1)}°C`
                            : '—'
                        } • ${formatReading(criticalPond.telemetry.turbidityNtu, 1)} NTU`)}
                </p>
              </div>

              {criticalSparkline && (
                <div className="bg-[#fef2f2] border border-[#fecaca] rounded-[12px] p-3 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-[#991b1b]">
                      Tren pH Sensor Terakhir
                    </span>
                    <span className="font-medium text-[#dc2626]">
                      Rentang aman 6,5–8,5
                    </span>
                  </div>
                  <svg
                    viewBox="0 0 280 54"
                    className="w-full h-[54px] overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="criticalWaterWaveGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#dc2626" stopOpacity="0.22" />
                        <stop offset="100%" stopColor="#dc2626" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path d={criticalSparkline.areaPath} fill="url(#criticalWaterWaveGrad)" />
                    <path
                      d={criticalSparkline.linePath}
                      fill="none"
                      stroke="#dc2626"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {criticalSparkline.last && (
                      <circle
                        cx={criticalSparkline.last.x}
                        cy={criticalSparkline.last.y}
                        r="4"
                        fill="#dc2626"
                        stroke="#ffffff"
                        strokeWidth="1.5"
                      />
                    )}
                  </svg>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleResolveAlert(criticalPond.id, criticalPond.name)}
                  className="flex-1 bg-[#dc2626] hover:bg-[#b91c1c] text-white h-[38px] rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  Tandai Ditangani
                </button>
                <Link
                  href="/mitra/insights"
                  className="px-4 h-[38px] rounded-[10px] border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] text-[#0f172a] text-[13px] font-semibold flex items-center justify-center"
                >
                  Detail
                </Link>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-4 flex items-center gap-3">
              <div className="size-9 rounded-full bg-[#e6f7f4] text-[#0d9488] flex items-center justify-center shrink-0">
                <CheckCircle2 className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#0f172a]">
                  Semua kolam dalam kondisi aman
                </p>
                <p className="text-[11px] text-[#64748b]">
                  Sensor pH, suhu, kekeruhan, dan TDS terpantau stabil.
                </p>
              </div>
            </div>
          )}

          {warningPond && (
            <Link
              href="/mitra/insights"
              className="bg-white border border-[#e2e8f0] rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-[#f8fafc] transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="size-4 text-[#d97706] shrink-0" />
                <span className="text-[12px] font-semibold text-[#0f172a] truncate">
                  {warningPond.name} •{' '}
                  {warningPond.sensor?.issues[0] ??
                    `pH ${formatReading(warningPond.telemetry.ph, 2)} perlu perhatian`}
                </span>
              </div>
              <ChevronRight className="size-4 text-[#94a3b8] shrink-0" />
            </Link>
          )}
        </section>

        {/* Tugas Monitoring Hari Ini */}
        {monitoringTasks.length > 0 && (
          <section className="flex flex-col gap-[10px]">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold leading-[22px] text-[#0f172a]">
                Tugas Monitoring
              </h2>
              <span className="text-[12px] font-medium text-[#64748b] tabular-nums">
                {doneTasks}/{monitoringTasks.length} selesai
              </span>
            </div>

            <div className="bg-white border border-[#e2e8f0] rounded-[16px] divide-y divide-[#e2e8f0]">
              {monitoringTasks.slice(0, 3).map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTaskCompleted(task.id)}
                  className="w-full px-3.5 py-3 flex items-center gap-3 text-left hover:bg-[#f8fafc] transition-colors cursor-pointer"
                >
                  {task.completed ? (
                    <CheckCircle2 className="size-[18px] text-[#0d9488] shrink-0" />
                  ) : (
                    <Circle className="size-[18px] text-[#cbd5e1] shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-[13px] font-medium truncate ${
                        task.completed ? 'line-through text-[#94a3b8]' : 'text-[#0f172a]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-[11px] text-[#64748b] truncate">
                      {task.scheduledTime}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Kondisi Kolam Utama */}
        {featuredPond && (
          <section className="flex flex-col gap-[10px]">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-bold leading-[22px] text-[#0f172a]">
                Kondisi Kolam
              </h2>
              <Link
                href="/mitra/ponds"
                className="text-[13px] font-semibold text-[#0c6b98] flex items-center gap-0.5"
              >
                <span>Detail Sensor</span>
                <ChevronRight className="size-4" />
              </Link>
            </div>

            <Link
              href={`/mitra/ponds/${featuredPond.id}`}
              className="bg-white border border-[#e2e8f0] rounded-[16px] overflow-hidden hover:border-[#cbd5e1] transition-colors"
            >
              <div className="relative h-[120px] w-full bg-[#e2e8f0]">
                <img
                  src={featuredPond.imageUrl || '/images/pond-1.jpg'}
                  alt={featuredPond.name}
                  className="size-full object-cover"
                />
                <span className="absolute left-3 bottom-3 bg-black/60 backdrop-blur-sm text-white text-[11px] font-semibold px-2.5 py-1 rounded-full tabular-nums">
                  pH {formatReading(featuredPond.telemetry.ph, 2)} •{' '}
                  {featuredPond.telemetry.temperatureC != null
                    ? `${formatReading(featuredPond.telemetry.temperatureC, 1)}°C`
                    : '—'}{' '}
                  •{' '}
                  {featuredPond.telemetry.turbidityNtu != null
                    ? `${formatReading(featuredPond.telemetry.turbidityNtu, 1)} NTU`
                    : '—'}
                </span>
              </div>
              <div className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#0f172a] truncate">
                    {featuredPond.name} • {featuredPond.species}
                  </p>
                  <p className="text-[11px] font-medium text-[#64748b] mt-0.5">
                    Update {featuredSyncLabel} • Est.{' '}
                    {formatWeightKg(featuredPond.harvest.estimatedBiomassKg)}
                  </p>
                </div>
                <span className="bg-[#e6f7f4] text-[#0d9488] text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0">
                  {featuredPond.status}
                </span>
              </div>
            </Link>
          </section>
        )}

        {/* Ringkasan Cepat (3 Cards) */}
        <section className="flex flex-col gap-[10px]">
          <h2 className="text-[16px] font-bold leading-[22px] text-[#0f172a]">
            Ringkasan Cepat
          </h2>

          <div className="grid grid-cols-3 gap-2">
            <Link
              href="/mitra/devices"
              className="bg-white border border-[#e2e8f0] rounded-[14px] p-3 flex flex-col justify-between gap-2 hover:border-[#0c6b98]/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#64748b]">Perangkat</span>
                <Cpu className="size-3.5 text-[#0c6b98]" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#0f172a] tabular-nums">
                  {onlineDevices}/{devices.length} aktif
                </p>
                <p className="text-[10px] text-[#64748b] truncate mt-0.5">
                  Sensor IoT
                </p>
              </div>
            </Link>

            <Link
              href="/mitra/insights"
              className="bg-white border border-[#e2e8f0] rounded-[14px] p-3 flex flex-col justify-between gap-2 hover:border-[#0c6b98]/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#64748b]">Insight AI</span>
                <Sparkles className="size-3.5 text-[#0d9488]" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#0f172a] tabular-nums">
                  {counts.kritis + counts.perhatian > 0
                    ? `${counts.kritis + counts.perhatian} alert`
                    : 'Stabil'}
                </p>
                <p className="text-[10px] text-[#64748b] truncate mt-0.5">
                  Anomali Air
                </p>
              </div>
            </Link>

            <Link
              href="/mitra/reports"
              className="bg-white border border-[#e2e8f0] rounded-[14px] p-3 flex flex-col justify-between gap-2 hover:border-[#0c6b98]/40 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#64748b]">Laporan</span>
                <FileBarChart2 className="size-3.5 text-[#0c6b98]" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#0f172a] tabular-nums">
                  {formatWeightKg(totalBiomassKg)}
                </p>
                <p className="text-[10px] text-[#64748b] truncate mt-0.5">
                  Estimasi Panen
                </p>
              </div>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
