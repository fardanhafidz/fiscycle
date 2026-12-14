'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coins,
  FileWarning,
  MessageSquareWarning,
  RefreshCw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminStore } from '@/store/useAdminStore';
import { useWastePointStore } from '@/store/useWastePointStore';

type TicketCategory =
  | 'Semua'
  | 'Selisih Bobot'
  | 'Kualitas / Ukuran'
  | 'Keterlambatan'
  | 'Sampah Ditolak'
  | 'Sengketa Bayar';

const CATEGORIES: TicketCategory[] = [
  'Semua',
  'Selisih Bobot',
  'Kualitas / Ukuran',
  'Keterlambatan',
  'Sampah Ditolak',
  'Sengketa Bayar',
];

export default function AdminEscalationPage() {
  const { escalations, resolveEscalation } = useAdminStore();
  const [selectedCategory, setSelectedCategory] = useState<TicketCategory>('Semua');
  const [selectedId, setSelectedId] = useState<string>('');
  const [resolving, setResolving] = useState(false);
  const wallets = useWastePointStore((s) => s.wallets);

  const tickets = escalations;
  const filteredTickets =
    selectedCategory === 'Semua'
      ? tickets
      : tickets.filter((t) => t.category === selectedCategory);

  const activeTicket =
    tickets.find((t) => t.id === selectedId) ?? filteredTickets[0] ?? tickets[0];
  const openCount = tickets.filter((t) => t.status !== 'resolved' && !t.resolutionNote).length;

  const handleResolve = async (ticketId: string, resolutionText: string) => {
    if (resolving) return;
    setResolving(true);
    try {
      await resolveEscalation(ticketId, resolutionText);
      toast.success(`Tiket ${ticketId} diselesaikan: ${resolutionText}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menyelesaikan tiket.');
    } finally {
      setResolving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a]">
      <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#e2e8f0] px-6 flex items-center justify-between">
        <div>
          <h1 className="text-[18px] font-bold text-[#0f172a] leading-tight">
            Pusat Eskalasi &amp; Resolusi SLA
          </h1>
          <p className="text-[12px] text-[#64748b]">
            Mediasi klaim kualitas panen, selisih timbangan B2B, dan perselisihan setoran limbah
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#fef3c7] border border-[#fde68a] px-3.5 py-1.5 text-[12px] font-bold text-[#b45309]">
            <Clock className="size-3.5" />
            <span>SLA Target &lt; 2 Jam • {openCount} Tiket Terbuka</span>
          </div>
          <div className="hidden md:flex items-center gap-1.5 rounded-full bg-[#e6f7f4] px-3 py-1.5 text-[11px] font-bold text-[#0d9488]">
            <ShieldCheck className="size-3.5" />
            <span>{Object.keys(wallets).length} Dompet Terpantau</span>
          </div>
        </div>
      </header>

      <div className="p-6 max-w-[1440px] mx-auto space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((category) => {
            const count =
              category === 'Semua'
                ? tickets.length
                : tickets.filter((t) => t.category === category).length;
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition border ${
                  isActive
                    ? 'bg-[#00629b] text-white border-[#00629b] shadow-xs'
                    : 'bg-white text-[#475569] border-[#e2e8f0] hover:bg-slate-50'
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 space-y-3">
            <div className="bg-white border border-[#e2e8f0] rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[14px] font-bold text-[#0f172a]">
                  Antrean Tiket Prioritas
                </h2>
                <span className="text-[11px] font-semibold text-[#64748b]">
                  Urutan SLA
                </span>
              </div>

              {filteredTickets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#cbd5e1] p-6 text-center text-[12px] text-[#64748b]">
                  Tidak ada tiket eskalasi pada kategori {selectedCategory}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredTickets.map((ticket) => {
                    const isSelected = activeTicket?.id === ticket.id;
                    const isResolved = ticket.status === 'resolved' || Boolean(ticket.resolutionNote);
                    return (
                      <button
                        key={ticket.id}
                        type="button"
                        onClick={() => setSelectedId(ticket.id)}
                        className={`w-full text-left rounded-xl p-3.5 border transition ${
                          isSelected
                            ? 'bg-[#f0f9ff] border-[#00629b] ring-1 ring-[#00629b]'
                            : 'bg-white border-[#e2e8f0] hover:border-[#cbd5e1] hover:bg-slate-50/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="font-mono text-[11px] font-bold text-[#00629b]">
                            {ticket.id}
                          </span>
                          {isResolved ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f7f4] px-2 py-0.5 text-[10px] font-bold text-[#0d9488]">
                              <CheckCircle2 className="size-3" />
                              Selesai
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                ticket.priority === 'high' || ticket.priority === 'Tinggi'
                                  ? 'bg-[#fef2f2] text-[#dc2626]'
                                  : 'bg-[#fffbeb] text-[#d97706]'
                              }`}
                            >
                              <AlertTriangle className="size-3" />
                              {ticket.slaDeadline}
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] font-bold text-[#0f172a] leading-snug">
                          {ticket.title}
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#64748b]">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-[#334155]">
                            {ticket.category}
                          </span>
                          <span>{new Date(ticket.createdAt).toLocaleDateString('id-ID')}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8">
            {activeTicket ? (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#e2e8f0] pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[12px] font-bold text-[#00629b] bg-[#eff6ff] px-2.5 py-0.5 rounded-md">
                        {activeTicket.id}
                      </span>
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-[#334155]">
                        {activeTicket.category}
                      </span>
                      {activeTicket.status === 'resolved' || activeTicket.resolutionNote ? (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#e6f7f4] text-[#0d9488]">
                          Terselesaikan
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#fef3c7] text-[#b45309]">
                          Batas SLA: {activeTicket.slaDeadline}
                        </span>
                      )}
                    </div>
                    <h2 className="text-[18px] font-bold text-[#0f172a]">
                      {activeTicket.title}
                    </h2>
                    <p className="text-[12px] text-[#64748b] mt-0.5">
                      {activeTicket.parties} • Dilaporkan{' '}
                      {new Date(activeTicket.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-[#0f172a] flex items-center gap-1.5">
                        <MessageSquareWarning className="size-4 text-[#d97706]" />
                        Detail Klaim Eskalasi
                      </span>
                      <span className="text-[10px] font-semibold text-[#64748b]">
                        Prioritas: {activeTicket.priority}
                      </span>
                    </div>

                    <p className="text-[12px] text-[#334155] leading-relaxed">
                      {activeTicket.description}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#e2e8f0] bg-white p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-bold text-[#0f172a] flex items-center gap-1.5">
                        <ShieldCheck className="size-4 text-[#0d9488]" />
                        Referensi {activeTicket.orderId || activeTicket.id}
                      </span>
                      <span className="rounded-full bg-[#e6f7f4] px-2.5 py-0.5 text-[10px] font-bold text-[#0d9488]">
                        {activeTicket.status}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#f8fafc] border border-[#e2e8f0] p-3.5 space-y-2">
                      <div>
                        <p className="text-[11px] text-[#64748b]">Asal Produksi &amp; Lokasi</p>
                        <p className="text-[13px] font-bold text-[#0f172a]">
                          {activeTicket.farmLocation}
                        </p>
                      </div>
                      <p className="text-[11px] text-[#0c6b98]">
                        Terhubung dengan catatan transaksi dan riwayat kualitas kolam di database Neon.
                      </p>
                    </div>
                  </div>
                </div>

                {activeTicket.status === 'resolved' || activeTicket.resolutionNote ? (
                  <div className="rounded-xl bg-[#e6f7f4] border border-[#99f6e4] p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 text-[#0d9488]">
                      <CheckCircle2 className="size-5 shrink-0" />
                      <div>
                        <p className="text-[13px] font-bold">
                          Keputusan Eskalasi Tercatat
                        </p>
                        <p className="text-[12px] text-[#0f766e]">
                          Tindakan: {activeTicket.resolutionNote || 'Terselesaikan'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pt-2 border-t border-[#e2e8f0] space-y-2.5">
                    <p className="text-[12px] font-bold text-[#0f172a]">
                      Pilih Tindakan Resolusi Mediasi
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <button
                        type="button"
                        disabled={resolving}
                        onClick={() =>
                          handleResolve(activeTicket.id, 'Penyesuaian Invoice & Partial Refund')
                        }
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-[#00629b] hover:bg-[#005282] text-white text-[12px] font-bold px-3 py-2.5 transition disabled:opacity-60"
                      >
                        <RefreshCw className="size-3.5" />
                        <span>Penyesuaian Invoice</span>
                      </button>

                      <button
                        type="button"
                        disabled={resolving}
                        onClick={() =>
                          handleResolve(activeTicket.id, 'Kredit +250 Eco-Points')
                        }
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] text-white text-[12px] font-bold px-3 py-2.5 transition disabled:opacity-60"
                      >
                        <Coins className="size-3.5" />
                        <span>Kredit +250 Eco-Points</span>
                      </button>

                      <button
                        type="button"
                        disabled={resolving}
                        onClick={() =>
                          handleResolve(activeTicket.id, 'Kirim Suplai Pengganti')
                        }
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#00629b] bg-white hover:bg-[#f0f9ff] text-[#00629b] text-[12px] font-bold px-3 py-2.5 transition disabled:opacity-60"
                      >
                        <Truck className="size-3.5" />
                        <span>Kirim Suplai Pengganti</span>
                      </button>

                      <button
                        type="button"
                        disabled={resolving}
                        onClick={() =>
                          handleResolve(activeTicket.id, 'Catat Peringatan SLA Mitra')
                        }
                        className="flex items-center justify-center gap-1.5 rounded-xl border border-[#e2e8f0] bg-white hover:bg-rose-50 text-[#dc2626] text-[12px] font-bold px-3 py-2.5 transition disabled:opacity-60"
                      >
                        <FileWarning className="size-3.5" />
                        <span>Catat Peringatan SLA</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white border border-[#e2e8f0] rounded-2xl p-8 text-center text-[13px] text-[#64748b]">
                Tidak ada tiket eskalasi aktif saat ini.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
