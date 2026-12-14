'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, Search } from 'lucide-react';
import { LEAD_STAGE_LABELS, LEAD_STAGE_ORDER } from '@/lib/constants';
import type { Lead } from '@/lib/types';

function StatusTimelineContent() {
  const [query, setQuery] = useState('');
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStatus = async (q = '') => {
    setLoading(true);
    setError('');
    try {
      const url = q ? `/api/auth/mitra/status?q=${encodeURIComponent(q)}` : '/api/auth/mitra/status';
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.lead) {
        setLead(null);
        setError(data?.error || 'Pengajuan belum ditemukan');
      } else {
        setLead(data.lead);
      }
    } catch {
      setError('Gagal memuat status pengajuan');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const currentIdx = lead ? LEAD_STAGE_ORDER.indexOf(lead.stage) : 0;

  return (
    <div className="w-full min-h-screen bg-white flex flex-col justify-between pb-8 select-none">
      <div>
        <div className="flex gap-[16px] h-[52px] items-center px-[20px] border-b border-[#f3f6f8]">
          <Link
            href="/auth/mitra"
            className="size-[24px] flex items-center justify-center text-[#283d55] hover:opacity-75 transition-opacity"
          >
            <ChevronLeft className="size-[20px]" />
          </Link>
          <h1 className="font-bold text-[#163252] text-[19px] font-sans">Status Pengajuan</h1>
        </div>

        <div className="flex flex-col gap-[16px] pt-[14px] px-[20px] w-full">
          <p className="font-normal text-[#8492a2] text-[13.5px] leading-[1.4]">
            Lacak progres pengajuan kemitraan Anda menggunakan ID pengajuan, nomor WhatsApp, atau email.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchStatus(query.trim());
            }}
            className="flex gap-2 w-full"
          >
            <div className="flex-1 flex items-center gap-2 bg-[#f4f7fa] rounded-lg px-3 h-10 border border-[#e2e8f0]">
              <Search className="size-4 text-[#64748b]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="LEAD-0123 / 0812... / email"
                className="flex-1 bg-transparent text-[13px] outline-none text-[#0f172a]"
              />
            </div>
            <button
              type="submit"
              className="px-4 h-10 rounded-lg bg-[#00629b] text-white text-[12px] font-bold cursor-pointer"
            >
              Cek
            </button>
          </form>

          {loading ? (
            <p className="text-[13px] text-[#64748b] py-6 text-center">Memuat status pengajuan...</p>
          ) : error || !lead ? (
            <div className="p-4 rounded-xl bg-[#fff8f6] border border-[#fed7aa] text-[13px] text-[#9a3412]">
              {error || 'Pengajuan belum ditemukan.'}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#f4f9fd] border border-[#cde7f5]">
                <p className="text-[11px] font-bold text-[#00629b]">{lead.id}</p>
                <p className="text-[16px] font-bold text-[#163252]">{lead.farmName}</p>
                <p className="text-[12px] text-[#64748b]">
                  Pemilik: {lead.ownerName} · {lead.city}
                </p>
                <p className="text-[12px] font-semibold text-[#0d9488] mt-1">
                  Tahap Saat Ini: {LEAD_STAGE_LABELS[lead.stage] || lead.stage}
                </p>
                {lead.issuedPartnerToken && (
                  <div className="mt-2 p-2.5 rounded-lg bg-white border border-[#7dd5b6]">
                    <p className="text-[11px] text-[#64748b]">Token Aktivasi Mitra:</p>
                    <p className="text-[14px] font-extrabold text-[#00629b]">{lead.issuedPartnerToken}</p>
                    <Link
                      href={`/auth/mitra/token?token=${encodeURIComponent(lead.issuedPartnerToken)}&contact=${encodeURIComponent(lead.phone)}`}
                      className="inline-block mt-1 text-[12px] font-bold text-[#0d9488] underline"
                    >
                      Aktivasi Sekarang →
                    </Link>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                {LEAD_STAGE_ORDER.slice(0, 9).map((stage, idx) => {
                  const done = idx < currentIdx;
                  const active = idx === currentIdx;
                  return (
                    <div
                      key={stage}
                      className={`flex items-center gap-3 p-2.5 rounded-lg ${
                        active ? 'bg-[#e5f5fd] border border-[#a2ddff]' : ''
                      }`}
                    >
                      <span
                        className={`size-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                          done
                            ? 'bg-[#20b885] text-white'
                            : active
                            ? 'bg-[#269dee] text-white'
                            : 'bg-[#e2e8f0] text-[#64748b]'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span
                        className={`text-[13px] ${
                          done || active ? 'font-bold text-[#163252]' : 'text-[#94a3b8]'
                        }`}
                      >
                        {LEAD_STAGE_LABELS[stage]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MitraStatusPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#64748b]">Memuat status...</div>}>
      <StatusTimelineContent />
    </Suspense>
  );
}
