'use client';

import React, { useState } from 'react';
import {
  Download,
  CheckCircle2,
  XCircle,
  Truck,
  Sparkles,
  Scale,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminStore } from '@/store/useAdminStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { useWastePointStore } from '@/store/useWastePointStore';
import { rankPondsForOrder, scorePondForOrder } from '@/lib/matching';
import { formatRupiah, formatDateId } from '@/lib/format';
import type { QualityGrade, WasteContribution } from '@/lib/types';

type LogisticsTab = 'waste' | 'matchmaking' | 'settlement';

export default function AdminSupplyPage() {
  const { approveSupplyAllocation } = useAdminStore();
  const { ponds, farm, bsfBatches, allocationOffers } = useMitraStore();
  const { orders } = useB2BCartStore();
  const { contributions, verifyWaste, rejectWaste } = useWastePointStore();

  const [activeTab, setActiveTab] = useState<LogisticsTab>('waste');

  // Waste verification modal/inline state (Golden Thread Step 2)
  const [editingContrib, setEditingContrib] = useState<WasteContribution | null>(null);
  const [actualKg, setActualKg] = useState<number>(42);
  const [grade, setGrade] = useState<QualityGrade>('A');
  const [targetBatchId, setTargetBatchId] = useState<string>(bsfBatches[0]?.id || '');

  // Supply allocation state
  const b2bOrders = orders.filter((o) => o.buyerChannel === 'b2b');
  const firstPendingOrder =
    b2bOrders.find((o) => o.status === 'Menunggu Alokasi') || b2bOrders[0];

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    firstPendingOrder?.id || ''
  );
  const [selectedPondId, setSelectedPondId] = useState<string>(ponds[0]?.id || '');
  const [allocatedKg, setAllocatedKg] = useState<number>(
    firstPendingOrder?.quantityKg || 0
  );

  const pendingWaste = contributions.filter(
    (c) => c.status === 'Menunggu Verifikasi' || c.status === 'Dijemput Kurir'
  );
  const verifiedWaste = contributions.filter((c) => c.status === 'Diterima');

  const selectedOrder =
    b2bOrders.find((o) => o.id === selectedOrderId) || b2bOrders[0];
  const selectedPond =
    ponds.find((p) => p.id === selectedPondId) || ponds[0];

  const rankedSuggestions = selectedOrder
    ? rankPondsForOrder(selectedOrder, ponds, farm)
    : [];
  const currentMatch =
    selectedOrder && selectedPond
      ? scorePondForOrder(selectedPond, selectedOrder)
      : { scorePct: 96, reason: 'Kecocokan spesies & ukuran optimal' };

  const handleOpenVerify = (item: WasteContribution) => {
    setEditingContrib(item);
    setActualKg(item.actualKg || item.estimatedKg);
    setGrade('A');
    setTargetBatchId(bsfBatches[0]?.id || '');
  };

  const handleConfirmVerify = async () => {
    if (!editingContrib) return;
    try {
      await verifyWaste(editingContrib.id, actualKg, grade, targetBatchId);
      toast.success(
        `Setoran ${editingContrib.id} (${actualKg} kg) terverifikasi Grade ${grade}!`,
        {
          description: `+${actualKg * 10} Eco-Points diterbitkan & dialokasikan ke ${targetBatchId || 'BSF'}.`,
        }
      );
      setEditingContrib(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memverifikasi setoran.');
    }
  };

  const handleQuickVerify = async (item: WasteContribution) => {
    const kg = item.actualKg || item.estimatedKg;
    const batchId = bsfBatches[0]?.id || '';
    try {
      await verifyWaste(item.id, kg, 'A', batchId);
      toast.success(`Setoran ${item.id} disetujui (+${kg * 10} Eco-Points)!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memverifikasi setoran.');
    }
  };

  const handleRejectWaste = async (id: string) => {
    try {
      await rejectWaste(id, 'Tercampur plastik > 15% saat intake');
      toast.info(`Setoran ${id} ditolak.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menolak setoran.');
    }
  };

  const handleSelectOrder = (orderId: string, qty: number) => {
    setSelectedOrderId(orderId);
    setAllocatedKg(qty);
  };

  const handleAllocateOrder = async () => {
    if (!selectedOrder || !selectedPond) return;
    try {
      const offers = await approveSupplyAllocation(selectedOrder.id, [
        {
          farmId: farm.id,
          pondId: selectedPond.id,
          allocatedKg: allocatedKg || selectedOrder.quantityKg,
        },
      ]);
      if (offers.length > 0) {
        toast.success(
          `Alokasi ${offers[0].id} (${allocatedKg || selectedOrder.quantityKg} kg ${selectedOrder.species}) ke ${selectedPond.name} (Skor ${currentMatch.scorePct}%) dikirim ke Mitra!`
        );
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat alokasi suplai.');
    }
  };

  const handleDownloadAuditCsv = () => {
    const header = ['Offer ID', 'Order ID', 'Buyer', 'Kolam', 'Komoditas', 'Volume kg', 'Estimasi Payout IDR', 'Status'];
    const rows = allocationOffers.map((off) => [
      off.id,
      off.orderId,
      off.buyerName,
      off.pondName,
      off.species,
      off.allocatedKg,
      off.estimatedPayoutIdr,
      off.status,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fiscycle-audit-logistik-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Log audit logistik & settlement berhasil diunduh!');
  };

  return (
    <div className="flex-1 flex flex-col bg-[#f8fafc] min-h-screen text-[#0f172a]">
      {/* Header (Figma 437:4308) */}
      <header className="bg-white border-b border-[#e2e8f0] px-6 py-3.5 flex items-center justify-between sticky top-0 z-20">
        <div>
          <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
            Transaksi &amp; Orkestrasi Logistik
          </h1>
          <p className="text-[11px] font-medium text-[#64748b]">
            Rute limbah organik, alokasi suplai multi-farm, dan settlement escrow
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadAuditCsv}
          className="h-9 px-4 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="size-3.5" />
          <span>Unduh Log Audit</span>
        </button>
      </header>

      <div className="p-6 flex flex-col gap-5">
        {/* Module Tabs (Figma 437:4321) */}
        <div className="flex items-center gap-2">
          {(
            [
              { key: 'waste', label: 'Rute Sampah Organik' },
              { key: 'matchmaking', label: 'Matchmaking Multi-Farm' },
              { key: 'settlement', label: 'Settlement & Escrow' },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              className={`h-9 px-4 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                activeTab === t.key
                  ? 'bg-[#0c6b98] text-white'
                  : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* PANEL 1: Spatial Waste-to-BSF Routing (7 cols) + Supply Allocation (5 cols) */}
        {activeTab === 'waste' && (
          <div className="grid grid-cols-12 gap-5 items-start">
            {/* 7-col Waste-to-BSF Board */}
            <section className="col-span-7 bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#0f172a]">
                  Peta Jarak Waste-to-BSF &amp; Antrean Verifikasi
                </h2>
                <span className="bg-[#e6f7f4] rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[#0f172a]">
                  {pendingWaste.length} Menunggu Verifikasi
                </span>
              </div>

              {/* Route Visualization Matrix */}
              <div className="h-[156px] rounded-xl bg-[#ebf5fa] border border-[#e2e8f0] p-4 flex items-center justify-between relative overflow-hidden">
                <div className="bg-white border border-[#e2e8f0] rounded-xl p-3 z-10 max-w-[180px]">
                  <p className="text-[11px] font-semibold text-[#0c6b98]">
                    Sumber B2B/B2C
                  </p>
                  <p className="text-[13px] font-bold text-[#0f172a]">
                    {pendingWaste[0]?.contributorName || 'Belum ada antrean'}
                  </p>
                  <p className="text-[11px] text-[#64748b]">
                    {pendingWaste[0] ? `${pendingWaste[0].estimatedKg} kg` : '0 kg'}
                  </p>
                </div>

                <div className="flex-1 flex flex-col items-center px-3 z-10">
                  <div className="w-full border-t-2 border-dashed border-[#0d9488] relative flex justify-center">
                    <span className="-top-3 absolute bg-white border border-[#0d9488] rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-[#0d9488] inline-flex items-center gap-1">
                      <Truck className="size-3" /> 4,2 km → Kurir
                    </span>
                  </div>
                </div>

                <div className="bg-[#e6f7f4] border border-[#0d9488] rounded-xl p-3 z-10 max-w-[180px]">
                  <p className="text-[11px] font-semibold text-[#0d9488]">
                    Unit Biopond Tujuan
                  </p>
                  <p className="text-[13px] font-bold text-[#0f172a]">
                    Biopond #BSF-04
                  </p>
                  <p className="text-[11px] text-[#0f172a]">
                    +{((pendingWaste[0]?.estimatedKg || 42) * 10)} Eco-Points
                  </p>
                </div>
              </div>

              {/* Pending Verification Items */}
              <div className="flex flex-col gap-2.5">
                {pendingWaste.map((item) => (
                  <article
                    key={item.id}
                    className="bg-[#f8fafc] border border-[#e2e8f0] rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] font-bold text-[#0c6b98]">
                          {item.id}
                        </span>
                        <span className="text-[14px] font-semibold text-[#0f172a]">
                          {item.contributorName} → Biopond #BSF-04
                        </span>
                      </div>
                      <p className="text-[11px] font-medium text-[#64748b] mt-0.5">
                        {item.estimatedKg} kg {item.categoryLabel} • +{item.estimatedKg * 10} Eco-Points
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenVerify(item)}
                        className="h-8 px-3 rounded-full bg-white border border-[#e2e8f0] text-[11px] font-medium text-[#0f172a] hover:bg-slate-100 cursor-pointer"
                      >
                        Edit Timbangan
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickVerify(item)}
                        className="h-8 px-3 rounded-full bg-[#0c6b98] text-white text-[11px] font-medium hover:bg-[#09577c] cursor-pointer"
                      >
                        Setujui Poin
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRejectWaste(item.id)}
                        className="h-8 w-8 rounded-full bg-[#fee2e2] text-[#dc2626] flex items-center justify-center hover:bg-rose-200 cursor-pointer"
                        title="Tolak Setoran"
                      >
                        <XCircle className="size-4" />
                      </button>
                    </div>
                  </article>
                ))}

                {verifiedWaste.slice(0, 2).map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-[#e2e8f0] rounded-xl p-3 flex items-center justify-between opacity-85"
                  >
                    <div>
                      <p className="text-[13px] font-semibold text-[#0f172a]">
                        {item.id} • {item.contributorName} ({item.actualKg || item.estimatedKg} kg)
                      </p>
                      <p className="text-[11px] text-[#64748b]">
                        Terverifikasi Grade {item.qualityGrade || 'A'} → {item.bsfBatchId || '-'} (+{item.pointsAwarded} Poin)
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#e6f7f4] text-[#0d9488] text-[11px] font-semibold">
                      Diterima
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* 5-col Multi-Farm Supply Allocation Card */}
            <section className="col-span-5 bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-semibold text-[#0f172a]">
                  Alokasi Suplai Multi-Farm
                </h2>
                {selectedOrder && (
                  <span className="bg-[#ebf5fa] rounded-full px-2.5 py-0.5 text-[11px] font-mono font-medium text-[#0c6b98]">
                    #{selectedOrder.id}
                  </span>
                )}
              </div>

              {/* Order Selector */}
              <div className="flex flex-col gap-1.5">
                {b2bOrders.slice(0, 3).map((ord) => (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => handleSelectOrder(ord.id, ord.quantityKg)}
                    className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      selectedOrder?.id === ord.id
                        ? 'bg-[#ebf5fa] border-[#0c6b98]'
                        : 'bg-[#f8fafc] border-[#e2e8f0]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[#0f172a]">
                        {ord.buyerName} ({ord.id})
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white text-[#0c6b98]">
                        {ord.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#64748b] mt-0.5">
                      {ord.quantityKg} kg {ord.species} ({ord.sizeGradeLabel}) •{' '}
                      {formatRupiah(ord.totalIdr)}
                    </p>
                  </button>
                ))}
              </div>

              {/* AI Match Candidate Preview */}
              <div className="bg-[#e6f7f4] rounded-xl p-3 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#0f172a]">
                    {selectedPond?.name} ({currentMatch.scorePct}% Cocok)
                  </span>
                  <span className="text-[13px] font-semibold text-[#0c6b98]">
                    {allocatedKg} kg
                  </span>
                </div>
                <div className="h-2 bg-white rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#0c6b98] rounded-full"
                    style={{ width: `${currentMatch.scorePct}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#0f172a]">
                  {currentMatch.reason} • Estimasi {selectedPond?.harvest.estimatedBiomassKg} kg siap panen
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('matchmaking')}
                  className="text-[11px] font-medium text-[#0c6b98] underline cursor-pointer"
                >
                  Pilih Kolam Lain
                </button>
                <button
                  type="button"
                  onClick={handleAllocateOrder}
                  className="h-9 px-4 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[11px] font-semibold cursor-pointer transition-colors"
                >
                  Terbitkan Alokasi Kontrak
                </button>
              </div>
            </section>
          </div>
        )}

        {/* PANEL 2: Full Multi-Farm Matchmaking Matrix */}
        {activeTab === 'matchmaking' && (
          <div className="grid grid-cols-12 gap-5">
            <section className="col-span-5 bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-2.5">
              <h2 className="text-[15px] font-semibold text-[#0f172a]">
                Antrean Pesanan B2B
              </h2>
              {b2bOrders.map((ord) => (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => handleSelectOrder(ord.id, ord.quantityKg)}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    selectedOrder?.id === ord.id
                      ? 'bg-[#ebf5fa] border-[#0c6b98]'
                      : 'bg-[#f8fafc] border-[#e2e8f0]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[#0f172a]">
                      {ord.id} · {ord.buyerName}
                    </span>
                    <span className="text-[11px] font-medium text-[#0c6b98]">
                      {ord.status}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#64748b] mt-0.5">
                    {ord.quantityKg} kg {ord.species} · Kirim {formatDateId(ord.deliveryDate)}
                  </p>
                </button>
              ))}
            </section>

            <section className="col-span-7 bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-[#0f172a] flex items-center gap-1.5">
                  <Sparkles className="size-4 text-[#0c6b98]" />
                  Rekomendasi Kolam AI untuk {selectedOrder?.id}
                </h2>
                <span className="text-[11px] text-[#64748b]">
                  Target: {selectedOrder?.quantityKg} kg {selectedOrder?.species}
                </span>
              </div>

              <div className="flex flex-col gap-2.5">
                {rankedSuggestions.slice(0, 4).map((sug) => {
                  const isChosen = selectedPondId === sug.pondId;
                  return (
                    <button
                      key={sug.pondId}
                      type="button"
                      onClick={() => {
                        setSelectedPondId(sug.pondId);
                        setAllocatedKg(sug.suggestedKg);
                      }}
                      className={`p-3 rounded-xl border flex items-center justify-between text-left cursor-pointer ${
                        isChosen
                          ? 'bg-[#e6f7f4] border-[#0d9488]'
                          : 'bg-[#f8fafc] border-[#e2e8f0]'
                      }`}
                    >
                      <div>
                        <p className="text-[13px] font-semibold text-[#0f172a]">
                          {sug.pondName} • {sug.farmName}
                        </p>
                        <p className="text-[11px] text-[#64748b]">
                          {sug.reason} • Estimasi panen {sug.suggestedKg} kg
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white text-[#0c6b98] text-[12px] font-bold">
                        {sug.matchScorePct}% Cocok
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleAllocateOrder}
                className="h-10 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="size-4" />
                <span>Setujui Alokasi &amp; Kirim Penawaran ke Mitra</span>
              </button>
            </section>
          </div>
        )}

        {/* PANEL 3: Settlement & Escrow */}
        {activeTab === 'settlement' && (
          <section className="bg-white border border-[#e2e8f0] rounded-2xl p-4 flex flex-col gap-3">
            <h2 className="text-[16px] font-semibold text-[#0f172a]">
              Status Kontrak Alokasi &amp; Escrow Payout
            </h2>
            <div className="divide-y divide-[#e2e8f0]">
              {allocationOffers.map((off) => (
                <div
                  key={off.id}
                  className="py-3 flex items-center justify-between text-[13px]"
                >
                  <div>
                    <p className="font-semibold text-[#0f172a]">
                      {off.id} • {off.buyerName} ← {off.farmId} ({off.pondName})
                    </p>
                    <p className="text-[11px] text-[#64748b]">
                      {off.allocatedKg} kg {off.species} • AI Score {off.aiMatchScorePct}% • Order{' '}
                      {off.orderId}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#0f172a]">
                      {formatRupiah(off.estimatedPayoutIdr)}
                    </p>
                    <span
                      className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        off.status === 'Diterima'
                          ? 'bg-[#e6f7f4] text-[#0d9488]'
                          : 'bg-[#fef3c7] text-[#d97706]'
                      }`}
                    >
                      {off.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Verify Weight Modal */}
      {editingContrib && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#e2e8f0] rounded-2xl w-full max-w-md p-5 flex flex-col gap-3 shadow-xl">
            <div className="flex items-center gap-2 border-b border-[#e2e8f0] pb-2">
              <Scale className="size-4 text-[#0c6b98]" />
              <h3 className="text-[15px] font-bold text-[#0f172a]">
                Verifikasi Timbangan {editingContrib.id}
              </h3>
            </div>

            <p className="text-[12px] text-[#64748b]">
              Penyetor: <strong>{editingContrib.contributorName}</strong> (Estimasi{' '}
              {editingContrib.estimatedKg} kg)
            </p>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold">Berat Aktual (kg)</span>
              <input
                type="number"
                value={actualKg}
                onChange={(e) => setActualKg(Number(e.target.value) || 0)}
                className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold">Grade Kualitas</span>
                <select
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as QualityGrade)}
                  className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px]"
                >
                  <option value="A">Grade A (Prima)</option>
                  <option value="B">Grade B (Baik)</option>
                  <option value="C">Grade C (Sortir)</option>
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold">Target Batch BSF</span>
                <select
                  value={targetBatchId}
                  onChange={(e) => setTargetBatchId(e.target.value)}
                  className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px]"
                >
                  {bsfBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.id} ({b.status})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="bg-[#e6f7f4] rounded-xl p-2.5 text-[12px] font-medium text-[#0f172a]">
              Poin diterbitkan: <strong>+{actualKg * 10} Eco-Points</strong> →{' '}
              {targetBatchId}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingContrib(null)}
                className="flex-1 h-10 rounded-full border border-[#e2e8f0] text-[12px] font-medium cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmVerify}
                className="flex-1 h-10 rounded-full bg-[#0c6b98] text-white text-[12px] font-semibold cursor-pointer"
              >
                Verifikasi &amp; Terbitkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
