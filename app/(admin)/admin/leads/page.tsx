'use client';

import React, { useState } from 'react';
import {
  Search,
  Download,
  Plus,
  KeyRound,
  CheckCircle2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAdminStore } from '@/store/useAdminStore';
import { useMitraStore } from '@/store/useMitraStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';
import { LEAD_STAGE_ORDER, LEAD_STAGE_LABELS } from '@/lib/constants';
import LeadDetailDrawer from '@/components/admin/LeadDetailDrawer';
import type { FishSpecies, LeadStage } from '@/lib/types';

type PartnerTab = 'mitra' | 'bsf' | 'b2b';

export default function AdminLeadsPage() {
  const { leads, selectLead, createLeadFromApplication } = useAdminStore();
  const bsfBatches = useMitraStore((s) => s.bsfBatches);
  const orders = useB2BCartStore((s) => s.orders);

  const [partnerTab, setPartnerTab] = useState<PartnerTab>('mitra');
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'semua' | LeadStage>('semua');
  const [speciesFilter, setSpeciesFilter] = useState<'Semua' | FishSpecies>('Semua');
  const [showNewLeadModal, setShowNewLeadModal] = useState(false);

  // Quick Add Lead Form State
  const [newOwner, setNewOwner] = useState('');
  const [newFarm, setNewFarm] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newSpecies, setNewSpecies] = useState<FishSpecies>('Nila');
  const [creatingLead, setCreatingLead] = useState(false);

  const totalLeadsAll = leads.length;
  const b2bBuyerCount = new Set(
    orders.filter((o) => o.buyerChannel === 'b2b').map((o) => o.buyerUserId)
  ).size;

  const filteredLeads = leads.filter((l) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      l.farmName.toLowerCase().includes(q) ||
      l.ownerName.toLowerCase().includes(q) ||
      l.city.toLowerCase().includes(q) ||
      l.id.toLowerCase().includes(q);
    const matchesStage = stageFilter === 'semua' ? true : l.stage === stageFilter;
    const matchesSpecies =
      speciesFilter === 'Semua' ? true : l.primarySpecies === speciesFilter;
    return matchesSearch && matchesStage && matchesSpecies;
  });

  const handleExportCsv = () => {
    const header = ['ID', 'Nama Tambak', 'Pemilik', 'Telepon', 'Kota', 'Komoditas', 'Tahap', 'Token'];
    const rows = filteredLeads.map((l) => [
      l.id,
      l.farmName,
      l.ownerName,
      l.phone,
      l.city,
      l.primarySpecies,
      LEAD_STAGE_LABELS[l.stage],
      l.issuedPartnerToken || '-',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fiscycle-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Data ${filteredLeads.length} prospek & mitra diekspor ke CSV!`);
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingLead) return;
    if (!newOwner.trim() || !newFarm.trim() || !newPhone.trim() || !newEmail.trim()) {
      toast.error('Nama pemilik, nama tambak, nomor HP, dan email wajib diisi');
      return;
    }
    setCreatingLead(true);
    try {
      const created = await createLeadFromApplication({
        ownerName: newOwner.trim(),
        farmName: newFarm.trim(),
        city: newCity.trim() || 'Indonesia',
        province: 'Jawa Timur',
        phone: newPhone.trim(),
        email: newEmail.trim(),
        areaM2: 2000,
        pondCount: 4,
        primarySpecies: newSpecies,
      });
      toast.success(`Lead baru ${created.id} (${created.farmName}) ditambahkan!`);
      setNewOwner('');
      setNewFarm('');
      setNewPhone('');
      setNewEmail('');
      setShowNewLeadModal(false);
      selectLead(created.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menambah lead.');
    } finally {
      setCreatingLead(false);
    }
  };

  const FUNNEL_HIGHLIGHT_STAGES: LeadStage[] = [
    'lead_baru',
    'call_terjadwal',
    'qualified',
    'assessment',
    'penawaran',
    'kontrak',
    'onboarding',
    'mitra_aktif',
  ];

  return (
    <div className="flex-1 flex flex-col bg-[#f8fafc] min-h-screen text-[#0f172a]">
      {/* Header - Top Bar (Figma 437:3996) */}
      <header className="bg-white border-b border-[#e2e8f0] px-6 py-3.5 flex items-center justify-between sticky top-0 z-20">
        <div>
          <h1 className="text-[20px] font-bold leading-[28px] text-[#0f172a]">
            Manajemen &amp; Verifikasi Mitra
          </h1>
          <p className="text-[11px] font-medium text-[#64748b] leading-[16px]">
            Onboarding terpadu Mitra Tambak, Unit BSF, dan Pelanggan Usaha B2B • Total{' '}
            {totalLeadsAll} prospek
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-9 px-4 rounded-full bg-[#f8fafc] border border-[#e2e8f0] hover:bg-slate-100 text-[11px] font-medium text-[#0f172a] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="size-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewLeadModal(true)}
            className="h-9 px-4 rounded-full bg-[#0c6b98] hover:bg-[#09577c] text-white text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Tambah Lead</span>
          </button>
        </div>
      </header>

      <div className="p-6 flex flex-col gap-5">
        {/* Category Tabs (Figma 437:4014) */}
        <div className="flex items-center gap-2">
          {(
            [
              { key: 'mitra', label: `Mitra Tambak (${totalLeadsAll})` },
              { key: 'bsf', label: `Unit BSF (${bsfBatches.length})` },
              { key: 'b2b', label: `Pelanggan Usaha B2B (${b2bBuyerCount})` },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setPartnerTab(t.key)}
              className={`h-9 px-4 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                partnerTab === t.key
                  ? 'bg-[#0c6b98] text-white'
                  : 'bg-white border border-[#e2e8f0] text-[#0f172a]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Section - Funnel Onboarding Mitra (Figma 437:4021) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl p-3.5 grid grid-cols-8 gap-2">
          {FUNNEL_HIGHLIGHT_STAGES.map((stage) => {
            const count = leads.filter((l) => l.stage === stage).length;
            const isSelected = stageFilter === stage;
            const bgCls =
              stage === 'mitra_aktif'
                ? 'bg-[#e6f7f4]'
                : stage === 'onboarding'
                ? 'bg-[#fef3c7]'
                : stage === 'assessment'
                ? 'bg-[#ebf5fa]'
                : 'bg-[#f8fafc]';
            return (
              <button
                key={stage}
                type="button"
                onClick={() =>
                  setStageFilter(isSelected ? 'semua' : stage)
                }
                className={`${bgCls} rounded-xl p-2.5 text-left transition-all cursor-pointer border ${
                  isSelected
                    ? 'border-[#0c6b98] ring-1 ring-[#0c6b98]'
                    : 'border-transparent hover:border-[#cbd5e1]'
                }`}
              >
                <p className="text-[11px] font-medium text-[#64748b] truncate">
                  {LEAD_STAGE_LABELS[stage]}
                </p>
                <p
                  className={`text-[16px] font-semibold mt-0.5 ${
                    stage === 'assessment' ? 'text-[#0c6b98]' : 'text-[#0f172a]'
                  }`}
                >
                  {count}
                </p>
              </button>
            );
          })}
        </section>

        {/* Search & Filter Row */}
        <div className="bg-white border border-[#e2e8f0] rounded-2xl p-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-1 max-w-md bg-[#f8fafc] border border-[#e2e8f0] rounded-xl h-9 px-3">
            <Search className="size-4 text-[#64748b]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari tambak, pemilik, token, atau kota..."
              className="bg-transparent text-[12px] text-[#0f172a] placeholder:text-[#64748b] outline-none w-full"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(['Semua', 'Nila', 'Bandeng', 'Lele', 'Udang Vaname'] as const).map(
              (sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => setSpeciesFilter(sp)}
                  className={`h-8 px-3 rounded-full text-[11px] font-medium cursor-pointer transition-colors ${
                    speciesFilter === sp
                      ? 'bg-[#0f172a] text-white'
                      : 'bg-[#f8fafc] border border-[#e2e8f0] text-[#0f172a]'
                  }`}
                >
                  {sp}
                </button>
              )
            )}
            {stageFilter !== 'semua' && (
              <button
                type="button"
                onClick={() => setStageFilter('semua')}
                className="h-8 px-3 rounded-full bg-[#ebf5fa] text-[#0c6b98] text-[11px] font-semibold cursor-pointer"
              >
                Reset Stage Filter
              </button>
            )}
          </div>
        </div>

        {/* Section - Daftar Prospek dan Mitra Table (Figma 437:4063) */}
        <section className="bg-white border border-[#e2e8f0] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e2e8f0] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#0f172a]">
              Daftar Prospek &amp; Verifikasi ({filteredLeads.length} aktif)
            </h2>
            <span className="text-[11px] text-[#64748b]">
              Klik baris untuk membuka Drawer Verifikasi &amp; Penerbitan Token
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] font-semibold text-[#64748b]">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Nama Tambak / Usaha</th>
                  <th className="py-3 px-4">Pemilik &amp; Kontak</th>
                  <th className="py-3 px-4">Wilayah</th>
                  <th className="py-3 px-4">Komoditas</th>
                  <th className="py-3 px-4">Tahap Pipeline (11 Stages)</th>
                  <th className="py-3 px-4">Token Mitra</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e2e8f0] text-[12px]">
                {filteredLeads.map((lead) => {
                  const stageIdx = LEAD_STAGE_ORDER.indexOf(lead.stage);
                  const isActiveOrOnboard =
                    lead.stage === 'mitra_aktif' || lead.stage === 'onboarding';
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => selectLead(lead.id)}
                      className="hover:bg-[#f8fafc] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-mono text-[11px] font-semibold text-[#0c6b98]">
                        {lead.id}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#0f172a]">
                          {lead.farmName}
                        </p>
                        <p className="text-[11px] text-[#64748b]">
                          {lead.pondCount} kolam · {lead.areaM2} m²
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#0f172a]">
                          {lead.ownerName}
                        </p>
                        <p className="text-[11px] text-[#64748b]">{lead.phone}</p>
                      </td>
                      <td className="py-3 px-4 text-[#0f172a]">{lead.city}</td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#f1f5f9] text-[11px] font-medium text-[#0f172a]">
                          {lead.primarySpecies}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            isActiveOrOnboard
                              ? 'bg-[#e6f7f4] text-[#0d9488]'
                              : 'bg-[#ebf5fa] text-[#0c6b98]'
                          }`}
                        >
                          <span>
                            {stageIdx + 1}/11 · {LEAD_STAGE_LABELS[lead.stage]}
                          </span>
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {lead.issuedPartnerToken ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#e6f7f4] text-[#0d9488] font-mono text-[11px] font-semibold">
                            <KeyRound className="size-3" />
                            {lead.issuedPartnerToken}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[#64748b]">
                            Belum terbit
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectLead(lead.id);
                          }}
                          className="h-7 px-3 rounded-full bg-[#0c6b98] text-white text-[11px] font-medium hover:bg-[#09577c] cursor-pointer"
                        >
                          Detail &amp; Verifikasi
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Add Lead Modal */}
      {showNewLeadModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateLead}
            className="bg-white border border-[#e2e8f0] rounded-2xl w-full max-w-md p-5 flex flex-col gap-3 shadow-xl"
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#e2e8f0]">
              <h3 className="text-[16px] font-bold text-[#0f172a]">
                Tambah Calon Mitra Baru
              </h3>
              <button
                type="button"
                onClick={() => setShowNewLeadModal(false)}
                className="p-1 text-[#64748b] hover:text-[#0f172a]"
              >
                <X className="size-4" />
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#0f172a]">
                Nama Pemilik
              </span>
              <input
                type="text"
                value={newOwner}
                onChange={(e) => setNewOwner(e.target.value)}
                placeholder="Contoh: Pak Slamet"
                className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] outline-none focus:border-[#0c6b98]"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-[#0f172a]">
                Nama Tambak / Usaha
              </span>
              <input
                type="text"
                value={newFarm}
                onChange={(e) => setNewFarm(e.target.value)}
                placeholder="Contoh: Tambak Harmoni"
                className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] outline-none focus:border-[#0c6b98]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-[#0f172a]">
                  No. WhatsApp / HP
                </span>
                <input
                  type="tel"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] outline-none focus:border-[#0c6b98]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-[#0f172a]">
                  Email
                </span>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="pemilik@tambak.id"
                  className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] outline-none focus:border-[#0c6b98]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-[#0f172a]">
                  Kota
                </span>
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="Contoh: Sidoarjo"
                  className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] outline-none focus:border-[#0c6b98]"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-semibold text-[#0f172a]">
                  Komoditas
                </span>
                <select
                  value={newSpecies}
                  onChange={(e) => setNewSpecies(e.target.value as FishSpecies)}
                  className="h-10 bg-[#f8fafc] border border-[#e2e8f0] rounded-xl px-3 text-[13px] outline-none focus:border-[#0c6b98]"
                >
                  <option value="Nila">Nila</option>
                  <option value="Bandeng">Bandeng</option>
                  <option value="Lele">Lele</option>
                  <option value="Udang Vaname">Udang Vaname</option>
                </select>
              </label>
            </div>

            <button
              type="submit"
              disabled={creatingLead}
              className="mt-2 h-10 rounded-full bg-[#0c6b98] hover:bg-[#09577c] disabled:opacity-60 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="size-4" />
              <span>{creatingLead ? 'Menyimpan...' : 'Simpan Prospek'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Slide-Over Detail Drawer (11-Stage Advancement & Token Issuing) */}
      <LeadDetailDrawer />
    </div>
  );
}
