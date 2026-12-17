'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { computeFleetWaterAiSummary } from '@/lib/ai/expoDemo';
import { PARAMETER_LABELS, type RiskLevel } from '@/lib/ai/waterV3';
import type { Pond } from '@/lib/types';

export interface ExpoAiFleetRadarProps {
  ponds: Pond[];
  variant: 'mobile' | 'desktop';
  onSync: () => Promise<void>;
}

const RISK_BADGE: Record<RiskLevel, { label: string; className: string }> = {
  low: {
    label: 'Risiko Rendah',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  moderate: {
    label: 'Risiko Sedang',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  high: {
    label: 'Risiko Tinggi',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

function latestPondTimestampMs(ponds: Pond[]): number {
  let maxMs = 0;
  for (const pond of ponds) {
    const rec = pond.telemetry.recordedAt
      ? Date.parse(pond.telemetry.recordedAt)
      : NaN;
    if (Number.isFinite(rec) && rec > maxMs) maxMs = rec;
    for (const r of pond.sensor?.readings ?? []) {
      const ts = r.timestamp ? Date.parse(r.timestamp) : NaN;
      if (Number.isFinite(ts) && ts > maxMs) maxMs = ts;
    }
  }
  return maxMs > 0 ? maxMs : Date.UTC(2026, 11, 17, 12, 0, 0);
}

export default function ExpoAiFleetRadar({
  ponds,
  variant,
  onSync,
}: ExpoAiFleetRadarProps) {
  const [syncing, setSyncing] = useState(false);
  const [syncedAtMs, setSyncedAtMs] = useState<number | null>(null);
  const isDesktop = variant === 'desktop';

  const summary = useMemo(() => {
    const refMs = syncedAtMs ?? latestPondTimestampMs(ponds);
    return computeFleetWaterAiSummary(ponds, refMs);
  }, [ponds, syncedAtMs]);

  const handleSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await onSync();
      setSyncedAtMs(Date.now());
    } finally {
      setSyncing(false);
    }
  };

  const highest = summary.highestRiskPond;
  const highestBadge = highest ? RISK_BADGE[highest.riskLevel] : null;
  const detailHref = highest
    ? isDesktop
      ? `/desktop/ponds/${highest.pondId}`
      : `/mitra/ponds/${highest.pondId}`
    : isDesktop
    ? '/desktop/farms'
    : '/mitra/ponds';

  return (
    <section
      className={
        isDesktop
          ? 'bg-gradient-to-r from-[#f0f9ff] via-white to-[#ecfdf5] border border-[#bae6fd] rounded-2xl p-4 space-y-3'
          : 'bg-gradient-to-br from-[#f0f9ff] to-[#ecfdf5] border border-[#bae6fd] rounded-2xl p-3.5 space-y-3'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100/80 border border-emerald-300 text-emerald-800 text-[10.5px] font-bold">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
            IoT Realtime · Water AI v3
          </span>
          <span className="text-[11px] font-medium text-[#475569]">
            {summary.liveSensorPonds}/{summary.totalPonds} kolam aktif
          </span>
        </div>

        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="h-8 px-3 rounded-full bg-white border border-[#cbd5e1] hover:border-[#00629b] text-[#00629b] text-[11px] font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`size-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Menyinkronkan...' : 'Sinkronkan'}</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white/90 border border-emerald-200 rounded-xl px-3 py-2">
          <p className="text-[10px] font-medium text-[#64748b]">Normal</p>
          <p className="text-[18px] font-extrabold text-emerald-700 leading-tight">
            {summary.normalCount}
          </p>
        </div>
        <div className="bg-white/90 border border-amber-200 rounded-xl px-3 py-2">
          <p className="text-[10px] font-medium text-[#64748b]">Peringatan</p>
          <p className="text-[18px] font-extrabold text-amber-700 leading-tight">
            {summary.warningCount}
          </p>
        </div>
        <div className="bg-white/90 border border-rose-200 rounded-xl px-3 py-2">
          <p className="text-[10px] font-medium text-[#64748b]">Anomali</p>
          <p className="text-[18px] font-extrabold text-rose-700 leading-tight">
            {summary.anomalyCount}
          </p>
        </div>
      </div>

      {highest && highestBadge ? (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <ShieldAlert className="size-3.5 text-[#00629b] shrink-0" />
              <span className="text-[12px] font-bold text-[#173251] truncate">
                Sorotan AI: {highest.pondName} ({highest.species})
              </span>
              <span
                className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${highestBadge.className}`}
              >
                {highestBadge.label}
              </span>
              {highest.activeViolation && (
                <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white inline-flex items-center gap-1">
                  <AlertTriangle className="size-2.5" />
                  Pelanggaran Aktif
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#64748b]">
              Indikator Risiko +30m:{' '}
              <span className="font-bold text-[#173251]">
                {Math.round(highest.riskScore)}/100
              </span>
              {highest.topParameter
                ? ` · Kontributor utama: ${PARAMETER_LABELS[highest.topParameter]}`
                : ''}
            </p>
          </div>

          <Link
            href={detailHref}
            className="h-8 px-3 rounded-full bg-[#00629b] hover:bg-[#005180] text-white text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition-colors"
          >
            <span>Buka Diagnosis AI</span>
            <ArrowRight className="size-3.5" />
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-[#e2e8f0] rounded-xl p-3 flex items-center gap-2 text-[11px] text-[#64748b]">
          <Activity className="size-4 text-[#00629b] shrink-0" />
          <span>Menunggu pembacaan sensor IoT untuk pemindaian risiko armada kolam.</span>
        </div>
      )}
    </section>
  );
}
