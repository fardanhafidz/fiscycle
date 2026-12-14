'use client';

export const dynamic = 'force-dynamic';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMitraStore } from '@/store/useMitraStore';
import { toast } from 'sonner';
import { formatReading } from '@/lib/format';
import type { FishSpecies, CycleStage } from '@/lib/types';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Sparkles,
  Cpu,
  ChevronLeft,
  Clock,
  RefreshCw,
  X,
} from 'lucide-react';

function PondDetailContent() {
  const params = useParams<{ id: string }>();
  const pondId = params?.id || '';

  const { farm, ponds, resolvePondAlert, updatePond } = useMitraStore();
  const pond = ponds.find((p) => p.id === pondId);

  const [activeSection, setActiveSection] = useState<'ringkasan' | 'air' | 'pakan' | 'panen' | 'aktivitas'>('ringkasan');
  const [isResolving, setIsResolving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editName, setEditName] = useState('');
  const [editSpecies, setEditSpecies] = useState<FishSpecies>('Nila');
  const [editArea, setEditArea] = useState('');
  const [editPop, setEditPop] = useState('');
  const [editStage, setEditStage] = useState<CycleStage>('Pertumbuhan');

  // AI Forecaster State (Water Quality Models A/B/C + DSS)
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMode, setAiMode] = useState<'LIVE_FASTAPI' | 'DETERMINISTIC_FALLBACK' | null>(null);
  const [forecasts, setForecasts] = useState<Array<{
    horizon_minutes: number;
    ph: number;
    temperature_c: number;
    turbidity_ntu: number;
  }>>([]);
  const [aiRecommendations, setAiRecommendations] = useState<Array<{
    title: string;
    action: string;
    severity: string;
  }>>([]);

  const fetchWaterForecast = async () => {
    if (!pond) return;
    setAiLoading(true);
    try {
      const q = new URLSearchParams({
        ph: String(pond.telemetry.ph ?? 7.2),
        temperatureC: String(pond.telemetry.temperatureC ?? 28.5),
        turbidityNtu: String(pond.telemetry.turbidityNtu ?? 12),
      });
      if (pond.telemetry.dissolvedOxygenMgL != null) {
        q.set('doMgL', String(pond.telemetry.dissolvedOxygenMgL));
      }

      const res = await fetch(`/api/ai/recommend/${pond.id}?${q.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAiMode(data.mode);
        if (data.forecasts?.length) {
          setForecasts(data.forecasts);
        }
        if (data.recommendations?.length) {
          setAiRecommendations(data.recommendations);
        }
      }
    } catch {
      // safe fallback
    } finally {
      setAiLoading(false);
    }
  };

  useEffect(() => {
    if (pond) {
      fetchWaterForecast();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pond?.id, pond?.telemetry.ph, pond?.telemetry.temperatureC, pond?.status]);

  if (!pond) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-slate-500">Kolam tidak ditemukan.</p>
        <Link href="/mitra/ponds" className="mt-4 inline-block text-xs font-bold text-[#00629b]">
          Kembali ke Daftar Kolam
        </Link>
      </div>
    );
  }

  const doVal = pond.telemetry.dissolvedOxygenMgL;
  const nh3Val = pond.telemetry.ammoniaMgL;
  const phVal = pond.telemetry.ph;
  const tempVal = pond.telemetry.temperatureC;
  const turbVal = pond.telemetry.turbidityNtu;
  const tdsVal = pond.telemetry.tdsPpm;

  const isCritical = pond.status === 'Kritis';
  const isWarning = pond.status === 'Perhatian';

  const handleResolveAlert = async () => {
    setIsResolving(true);
    try {
      await resolvePondAlert(pond.id);
      toast.success(
        `Anomali ${pond.name} berhasil ditangani dan status kolam diperbarui di database.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui status kolam.');
    } finally {
      setIsResolving(false);
    }
  };

  const openEditModal = () => {
    setEditName(pond.name);
    setEditSpecies(pond.species);
    setEditArea(String(pond.areaM2));
    setEditPop(String(pond.initialPopulation));
    setEditStage(pond.cycleStage);
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingEdit || !editName.trim()) return;
    setSavingEdit(true);
    try {
      await updatePond(pond.id, {
        name: editName.trim(),
        species: editSpecies,
        areaM2: Number(editArea) || pond.areaM2,
        initialPopulation: Number(editPop) || pond.initialPopulation,
        cycleStage: editStage,
      });
      toast.success('Konfigurasi kolam berhasil diperbarui!');
      setEditOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi kolam.');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] pb-20 text-[#0f172a] font-sans antialiased">
      {/* Clean Daylight Top Bar */}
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
        <div className="col-span-8 text-center">
          <h1 className="text-[16px] font-semibold text-[#0f172a] leading-tight">
            {pond.name}
          </h1>
          <p className="text-[11px] font-medium text-[#64748b] truncate">
            {farm.name} · {pond.species} · H-{pond.cycleDay}
          </p>
        </div>
        <div className="col-span-2 flex justify-end">
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
              isCritical
                ? 'bg-[#fee2e2] text-[#dc2626]'
                : isWarning
                ? 'bg-[#fef3c7] text-[#d97706]'
                : 'bg-[#e6f7f4] text-[#0d9488]'
            }`}
          >
            {pond.status}
          </span>
        </div>
      </header>

      {/* Main Action Buttons */}
      <div className="px-4 mt-2 space-y-2">
        {isCritical || isWarning ? (
          <button
            type="button"
            disabled={isResolving}
            onClick={handleResolveAlert}
            className="w-full bg-[#00629b] hover:bg-[#005180] text-white font-bold text-[11px] min-h-[38px] rounded-[6px] flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.99] disabled:opacity-50"
          >
            <Sparkles className="size-3.5" />
            <span>
              {isResolving
                ? 'Menerapkan Tindakan AI...'
                : 'Tandai Sudah Ditangani & Pulihkan DO'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => toast.info('Kondisi kolam dalam status optimal dan aman.')}
            className="w-full bg-[#14b97c] text-white font-bold text-[11px] min-h-[38px] rounded-[6px] flex items-center justify-center gap-1.5 shadow-xs"
          >
            <CheckCircle2 className="size-3.5" />
            <span>Kondisi Kolam Normal &amp; Optimal</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            const el = document.getElementById('ai-recommendation-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          className="w-full bg-white border border-[#a9c9db] text-[#00629b] font-bold text-[11px] min-h-[38px] rounded-[6px] flex items-center justify-center transition hover:bg-slate-50 shadow-xs"
        >
          Lihat Analisis &amp; Diagnostik AI
        </button>
      </div>

      {/* Section Navigation Tabs */}
      <div className="px-4 mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'ringkasan', label: 'Ringkasan' },
            { id: 'air', label: 'Kualitas Air' },
            { id: 'pakan', label: 'Pakan' },
            { id: 'panen', label: 'Panen' },
            { id: 'aktivitas', label: 'Aktivitas' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSection(tab.id)}
            className={`px-3 py-1.5 rounded-[5px] text-[10px] font-bold whitespace-nowrap transition border ${
              activeSection === tab.id
                ? 'bg-[#e2f3fc] border-[#a9c9db] text-[#00629b]'
                : 'bg-white border-[#e7eff4] text-[#8192a5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Live Sensor Telemetry Cards (4 Bento Metrics) */}
      <div className="px-4 mt-4">
        <h2 className="text-[14px] font-bold text-[#173251] mb-2.5">
          Kondisi Air Saat Ini
        </h2>

        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {/* pH */}
            <div className="bg-white border border-[#e7eff4] rounded-[8px] p-3 shadow-xs flex flex-col justify-between">
              <div className="size-7 rounded-full bg-[#e5f8ef] flex items-center justify-center text-[#14b97c]">
                <CheckCircle2 className="size-4" />
              </div>
              <div className="mt-2">
                <p className="text-[21px] font-bold text-[#173251] leading-none">
                  {phVal != null ? phVal.toFixed(1).replace('.', ',') : 'Belum tersedia'}
                </p>
                <p className="text-[10px] font-bold text-[#173251] mt-1">pH Air</p>
                <p className="text-[9px] text-[#8192a5]">Optimal (6,5 - 8,5)</p>
              </div>
            </div>

            {/* Suhu */}
            <div className="bg-white border border-[#e7eff4] rounded-[8px] p-3 shadow-xs flex flex-col justify-between">
              <div className="size-7 rounded-full bg-[#e5f8ef] flex items-center justify-center text-[#14b97c]">
                <CheckCircle2 className="size-4" />
              </div>
              <div className="mt-2">
                <p className="text-[21px] font-bold text-[#173251] leading-none">
                  {tempVal != null ? `${tempVal.toFixed(1).replace('.', ',')} °C` : 'Belum tersedia'}
                </p>
                <p className="text-[10px] font-bold text-[#173251] mt-1">Suhu Air</p>
                <p className="text-[9px] text-[#8192a5]">Normal (24 - 32 °C)</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* DO (Dissolved Oxygen) */}
            <div
              className={`rounded-[8px] p-3 shadow-xs flex flex-col justify-between border ${
                doVal == null
                  ? 'bg-slate-50 border-[#e7eff4]'
                  : doVal < 4.0
                  ? 'bg-[#fdebea] border-[#fecdd3]'
                  : doVal < 5.0
                  ? 'bg-[#fff3df] border-[#fde68a]'
                  : 'bg-white border-[#e7eff4]'
              }`}
            >
              <div
                className={`size-7 rounded-full flex items-center justify-center ${
                  doVal == null
                    ? 'bg-slate-200 text-slate-500'
                    : doVal < 4.0
                    ? 'bg-rose-200 text-[#f34860]'
                    : doVal < 5.0
                    ? 'bg-amber-200 text-[#f69b23]'
                    : 'bg-[#e5f8ef] text-[#14b97c]'
                }`}
              >
                {doVal != null && doVal < 5.0 ? (
                  <AlertCircle className="size-4" />
                ) : (
                  <CheckCircle2 className="size-4" />
                )}
              </div>
              <div className="mt-2">
                <p
                  className={`font-bold leading-none ${
                    doVal == null
                      ? 'text-[14px] text-[#64748b]'
                      : doVal < 4.0
                      ? 'text-[21px] text-[#f34860]'
                      : 'text-[21px] text-[#173251]'
                  }`}
                >
                  {doVal != null ? `${doVal.toFixed(1).replace('.', ',')} mg/L` : 'Belum tersedia'}
                </p>
                <p className="text-[10px] font-bold text-[#173251] mt-1">
                  Oksigen Air (DO)
                </p>
                <p
                  className={`text-[9px] ${
                    doVal != null && doVal < 4.0
                      ? 'text-[#f34860] font-semibold'
                      : 'text-[#8192a5]'
                  }`}
                >
                  {doVal == null
                    ? 'Sensor DO belum terpasang'
                    : doVal < 4.0
                    ? 'Rendah (Target > 5,0)'
                    : 'Optimal (Aman)'}
                </p>
              </div>
            </div>

            {/* Kekeruhan */}
            <div className="bg-white border border-[#e7eff4] rounded-[8px] p-3 shadow-xs flex flex-col justify-between">
              <div className="size-7 rounded-full bg-[#fff3df] flex items-center justify-center text-[#f69b23]">
                <AlertTriangle className="size-4" />
              </div>
              <div className="mt-2">
                <p className="text-[21px] font-bold text-[#173251] leading-none">
                  {turbVal != null ? `${formatReading(turbVal, 1)} NTU` : 'Belum tersedia'}
                </p>
                <p className="text-[10px] font-bold text-[#173251] mt-1">Kekeruhan</p>
                <p className="text-[9px] text-[#8192a5]">
                  {tdsVal != null ? `TDS ${Math.round(tdsVal)} ppm` : 'Sensor kekeruhan'}
                </p>
              </div>
            </div>
          </div>

          {/* Nitrit & Amonia */}
          <div className="bg-white border border-[#e7eff4] rounded-[8px] p-3 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="size-7 rounded-full bg-[#f4ebff] flex items-center justify-center text-[#9857e8]">
                <BarChart3 className="size-4" />
              </div>
              <div>
                <p className="text-[15px] font-bold text-[#173251] leading-tight">
                  {nh3Val != null ? `${nh3Val} mg/L` : 'Belum tersedia'}
                </p>
                <p className="text-[10px] font-bold text-[#173251]">Nitrit &amp; Amonia</p>
              </div>
            </div>
            <span className="text-[9.5px] px-2 py-0.5 rounded-[4px] bg-[#e2f3fc] text-[#00629b] font-medium">
              {nh3Val != null ? 'Ambang Aman (< 0,05)' : 'Sensor NH₃ belum tersedia'}
            </span>
          </div>
        </div>
      </div>

      {/* AI Water Forecaster & DSS Diagnostic Section */}
      <div id="ai-recommendation-section" className="px-4 mt-4 space-y-2.5">
        <div className="bg-gradient-to-br from-white to-[#f0f8ff] border border-[#b8ddf2] rounded-[10px] p-3.5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <div className="size-6 rounded-md bg-[#00629b] text-white flex items-center justify-center">
                <Sparkles className="size-3.5" />
              </div>
              <div>
                <h3 className="text-[13px] font-bold text-[#173251]">
                  Analisis &amp; Prediksi Kualitas Air (Model A/B/C)
                </h3>
                <p className="text-[9px] text-[#8192a5]">
                  Ensemble ML Horizon 30m, 60m, 120m + DSS Air
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${
                  aiMode === 'LIVE_FASTAPI'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-amber-100 text-amber-800 border border-amber-300'
                }`}
              >
                <Cpu className="size-3" />
                {aiMode === 'LIVE_FASTAPI' ? 'LIVE FastAPI' : 'Fallback'}
              </span>
              <button
                type="button"
                onClick={fetchWaterForecast}
                disabled={aiLoading}
                className="p-1 rounded-md text-[#00629b] hover:bg-[#e2f3fc] transition disabled:opacity-50"
                title="Perbarui Prediksi AI"
              >
                <RefreshCw className={`size-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Forecast Table 30m / 60m / 120m */}
          <div className="bg-white border border-[#e7eff4] rounded-[8px] p-2 space-y-1.5">
            <div className="flex items-center justify-between text-[9px] font-bold text-[#8192a5] border-b border-slate-100 pb-1 px-1">
              <span>Horizon Prediksi</span>
              <span>pH Air</span>
              <span>Suhu (°C)</span>
              <span>Kekeruhan</span>
            </div>
            {forecasts.map((fc) => (
              <div
                key={fc.horizon_minutes}
                className="flex items-center justify-between text-[10px] px-1 py-0.5"
              >
                <span className="font-bold text-[#00629b] flex items-center gap-1">
                  <Clock className="size-3" /> +{fc.horizon_minutes} Menit
                </span>
                <span className="font-semibold text-[#173251]">{fc.ph.toFixed(2)}</span>
                <span className="font-semibold text-[#173251]">{fc.temperature_c.toFixed(1)}°C</span>
                <span className="font-semibold text-[#173251]">{fc.turbidity_ntu.toFixed(1)} NTU</span>
              </div>
            ))}
          </div>

          {/* DSS Recommendations */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold text-[#173251] block">
              Rekomendasi Tindakan AI:
            </span>
            {aiRecommendations.length > 0 ? (
              aiRecommendations.map((rec, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-[6px] text-[10px] border flex items-start gap-1.5 ${
                    rec.severity === 'Kritis'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : rec.severity === 'Perhatian'
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <span className="font-bold shrink-0">✓</span>
                  <div>
                    <span className="font-bold">{rec.title}: </span>
                    <span>{rec.action}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[9.5px] text-[#8192a5]">
                Parameter pH, Suhu, dan Kekeruhan diproyeksikan dalam rentang aman.
              </p>
            )}
          </div>

          {/* Action button if critical or warning */}
          {(isCritical || isWarning) && (
            <button
              type="button"
              onClick={handleResolveAlert}
              disabled={isResolving}
              className="w-full bg-[#00629b] hover:bg-[#005180] text-white font-bold text-[11px] py-2 rounded-[6px] transition active:scale-[0.99] flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Sparkles className="size-3.5" />
              <span>
                {isResolving ? 'Memulihkan Aerasi...' : 'Terapkan Rekomendasi & Pulihkan DO'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Perangkat Terhubung */}
      <div className="px-4 mt-4">
        <div className="bg-white border border-[#e7eff4] rounded-[10px] p-3 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#173251]">
              Perangkat Terhubung
            </h3>
            <Link
              href="/mitra/devices"
              className="text-[10px] text-[#00629b] font-medium hover:underline"
            >
              Lihat Data Perangkat →
            </Link>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-full bg-[#e2f3fc] flex items-center justify-center text-[#00629b]">
                <Cpu className="size-4" />
              </div>
              <div>
                <p className="text-[13px] font-bold text-[#173251]">
                  {pond.id}
                </p>
                <p className="text-[10px] text-[#8192a5]">
                  {pond.sensor ? `${pond.sensor.sourceType.toUpperCase()} Live Telemetry` : 'Sensor Kualitas Air'}
                </p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded-[4px] text-[9.5px] font-semibold bg-[#e5f8ef] text-[#14b97c]">
              {pond.sensor?.health === 'offline' ? 'Offline' : 'Online'}
            </span>
          </div>

          <p className="text-[10px] text-[#8192a5] pt-1 border-t border-slate-100">
            Sinkronisasi:{' '}
            {(() => {
              const ts = pond.sensor?.readings?.[0]?.timestamp || pond.telemetry.recordedAt;
              return ts ? new Date(ts).toLocaleString('id-ID') : 'Live';
            })()}
          </p>
        </div>
      </div>

      {/* Riwayat Kualitas Air (Dynamic Chart from telemetryHistory) */}
      <div className="px-4 mt-4">
        <div className="bg-white border border-[#e7eff4] rounded-[10px] p-3 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-bold text-[#173251]">
                Riwayat Kualitas Air
              </h3>
              <p className="text-[9px] text-[#8192a5]">
                Tren suhu (°C) dari {pond.telemetryHistory.length} pembacaan terakhir
              </p>
            </div>
            <span className="text-[10px] text-[#00629b] font-bold">
              Real-time Telemetry
            </span>
          </div>

          {(() => {
            const pts = pond.telemetryHistory
              .map((h) => ({ label: h.dayLabel, val: h.temperatureC ?? h.ph ?? 0 }))
              .filter((p) => Number.isFinite(p.val) && p.val > 0);
            if (pts.length < 2) {
              return (
                <p className="text-[11px] text-[#64748b] py-6 text-center bg-slate-50 rounded-md border border-slate-100">
                  Belum ada riwayat multi-titik yang tersimpan untuk kolam ini.
                </p>
              );
            }
            const vals = pts.map((p) => p.val);
            const minV = Math.min(...vals) - 0.5;
            const maxV = Math.max(...vals) + 0.5;
            const span = Math.max(1, maxV - minV);
            const poly = pts
              .map((p, idx) => {
                const x = Math.round((idx / (pts.length - 1)) * 300);
                const y = Math.round(90 - ((p.val - minV) / span) * 75);
                return `${x},${y}`;
              })
              .join(' ');
            const lastPt = pts[pts.length - 1];
            const lastY = Math.round(90 - ((lastPt.val - minV) / span) * 75);

            return (
              <>
                <div className="relative w-full h-[140px] bg-slate-50/60 rounded-md p-2 flex items-center justify-center overflow-hidden border border-slate-100">
                  <svg className="w-full h-full overflow-visible" viewBox="0 0 300 100" preserveAspectRatio="none">
                    <polyline
                      fill="none"
                      stroke={isCritical ? '#f34860' : '#00629b'}
                      strokeWidth="2.5"
                      points={poly}
                    />
                    <circle cx="300" cy={lastY} r="4" fill={isCritical ? '#f34860' : '#14b97c'} />
                  </svg>
                </div>
                <div className="flex items-center justify-between text-[8px] text-[#8192a5] px-1">
                  <span>{pts[0].label}</span>
                  <span>{pts[Math.floor(pts.length / 2)].label}</span>
                  <span className="font-bold text-[#173251]">{lastPt.label} ({lastPt.val.toFixed(1)}°C)</span>
                </div>
              </>
            );
          })()}

          <p className={`text-[10px] ${isCritical ? 'text-[#f34860]' : 'text-[#14b97c]'}`}>
            {isCritical
              ? `Perhatian diperlukan pada ${pond.name}. Cek pH (${formatReading(phVal, 1)}), Suhu (${formatReading(tempVal, 1)}°C), dan Kekeruhan (${formatReading(turbVal, 1)} NTU).`
              : `Kondisi air terpantau stabil (${formatReading(tempVal, 1)}°C, pH ${formatReading(phVal, 1)}).`}
          </p>
        </div>
      </div>

      {/* Informasi Kolam */}
      <div className="px-4 mt-4">
        <div className="bg-white border border-[#e7eff4] rounded-[10px] p-3 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#173251]">
              Informasi Kolam
            </h3>
            <button
              type="button"
              onClick={openEditModal}
              className="text-[10px] text-[#00629b] font-medium hover:underline cursor-pointer"
            >
              Edit →
            </button>
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">Jenis Ikan</span>
              <span className="font-semibold text-[#173251]">{pond.species}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">Umur Budidaya</span>
              <span className="font-semibold text-[#173251]">
                {pond.cycleDay} hari
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">Luas Kolam</span>
              <span className="font-semibold text-[#173251]">{pond.areaM2} m²</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">Populasi Awal</span>
              <span className="font-semibold text-[#173251]">
                {pond.initialPopulation.toLocaleString('id-ID')} ekor
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">Fase Budidaya</span>
              <span className="font-semibold text-[#173251]">{pond.cycleStage}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pakan & Pertumbuhan */}
      <div className="px-4 mt-4">
        <div className="bg-white border border-[#e7eff4] rounded-[10px] p-3 shadow-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#173251]">
              Pakan &amp; Pertumbuhan
            </h3>
            <Link
              href="/mitra/feed"
              className="text-[10px] text-[#00629b] font-medium hover:underline"
            >
              Lihat Detail →
            </Link>
          </div>

          <div className="space-y-1 text-[11px]">
            <p className="text-[#8192a5]">Jadwal Berikutnya</p>
            <p className="text-[18px] font-bold text-[#173251]">
              {pond.feed.nextFeedTime} · {Math.round(pond.feed.dailyTargetKg / 2)} kg
            </p>
            <div className="pt-1 flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-[4px] text-[9.5px] font-semibold bg-[#fff3df] text-[#f69b23]">
                Pakan BSF Sirkular {pond.feed.bsfMaggotSharePct}%
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <div>
              <p className="text-[#8192a5]">Bobot rata-rata ikan</p>
              <p className="text-[18px] font-bold text-[#173251] mt-0.5">
                {pond.harvest.avgWeightG} g/ekor
              </p>
            </div>
            <div className="text-right">
              <p className="text-[#8192a5]">Survival Rate (SR)</p>
              <p className="text-[14px] font-bold text-[#14b97c] mt-0.5">
                {pond.harvest.survivalRatePct}%
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Rencana Panen */}
      <div className="px-4 mt-4">
        <div className="bg-white border border-[#e7eff4] rounded-[10px] p-3 shadow-xs space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[14px] font-bold text-[#173251]">
              Rencana Panen
            </h3>
            <Link
              href="/mitra/harvest"
              className="text-[10px] text-[#00629b] font-medium hover:underline"
            >
              Lihat Pasar →
            </Link>
          </div>

          <p className="text-[18px] font-bold text-[#173251]">
            {pond.harvest.windowStart} s/d {pond.harvest.windowEnd}
          </p>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-[4px] text-[9.5px] font-semibold bg-[#e2f3fc] text-[#00629b]">
              {pond.harvest.readinessStatus}
            </span>
            <span className="text-[11px] text-[#8192a5]">
              Estimasi: {pond.harvest.estimatedBiomassKg} kg
            </span>
          </div>
        </div>
      </div>

      {/* Aktivitas Terbaru */}
      <div className="px-4 mt-4">
        <div className="bg-white border border-[#e7eff4] rounded-[10px] p-3 shadow-xs space-y-2">
          <h3 className="text-[14px] font-bold text-[#173251]">
            Aktivitas Terbaru
          </h3>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">
                {isCritical ? 'Peringatan kualitas air aktif' : 'Status air normal'}
              </span>
              <span
                className={`font-semibold ${
                  isCritical ? 'text-[#f34860]' : 'text-[#14b97c]'
                }`}
              >
                {pond.status}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">Sinkronisasi sensor</span>
              <span className="font-semibold text-[#173251]">
                {(() => {
                  const ts = pond.sensor?.readings?.[0]?.timestamp || pond.telemetry.recordedAt;
                  return ts
                    ? new Date(ts).toLocaleTimeString('id-ID', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Live';
                })()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8192a5]">Realisasi pakan hari ini</span>
              <span className="font-semibold text-[#173251]">
                {pond.feed.realizedTodayKg} / {pond.feed.dailyTargetKg} kg
              </span>
            </div>
          </div>
        </div>
      </div>

      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-white rounded-2xl w-full max-w-sm p-4 space-y-3 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#173251]">
                Edit Konfigurasi Kolam
              </h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="size-4" />
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-slate-600">Nama Kolam</span>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-10 px-3 border border-slate-200 rounded-lg text-[13px]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Komoditas</span>
                <select
                  value={editSpecies}
                  onChange={(e) => setEditSpecies(e.target.value as FishSpecies)}
                  className="w-full h-10 px-2 border border-slate-200 rounded-lg text-[13px] bg-white"
                >
                  <option value="Nila">Nila</option>
                  <option value="Lele">Lele</option>
                  <option value="Bandeng">Bandeng</option>
                  <option value="Udang Vaname">Udang Vaname</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Fase</span>
                <select
                  value={editStage}
                  onChange={(e) => setEditStage(e.target.value as CycleStage)}
                  className="w-full h-10 px-2 border border-slate-200 rounded-lg text-[13px] bg-white"
                >
                  <option value="Persiapan">Persiapan</option>
                  <option value="Tebar Benih">Tebar Benih</option>
                  <option value="Pertumbuhan">Pertumbuhan</option>
                  <option value="Menjelang Panen">Menjelang Panen</option>
                  <option value="Siap Panen">Siap Panen</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Luas (m²)</span>
                <input
                  type="number"
                  value={editArea}
                  onChange={(e) => setEditArea(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-[13px]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-slate-600">Populasi (ekor)</span>
                <input
                  type="number"
                  value={editPop}
                  onChange={(e) => setEditPop(e.target.value)}
                  className="w-full h-10 px-3 border border-slate-200 rounded-lg text-[13px]"
                />
              </label>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="flex-1 h-10 rounded-lg border border-slate-200 text-[12px] font-semibold text-slate-600"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="flex-1 h-10 rounded-lg bg-[#00629b] text-white text-[12px] font-semibold disabled:opacity-60"
              >
                {savingEdit ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function PondDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-500 text-sm">
          Memuat data detail kolam...
        </div>
      }
    >
      <PondDetailContent />
    </Suspense>
  );
}
