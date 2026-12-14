'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  MonitorSmartphone,
  Share,
  Smartphone,
  Wifi,
} from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function InstallPwaPage() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      nav.standalone === true;
    const ua = navigator.userAgent || '';
    setIsStandalone(standalone);
    setIsIos(/iphone|ipad|ipod/i.test(ua));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalledNow(true);
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstalledNow(true);
      setIsStandalone(true);
    }
    setDeferredPrompt(null);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#173251] flex flex-col justify-between p-5">
      <div>
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#00629b] hover:underline"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali</span>
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#e6f3fb] text-[#00629b]">
            PWA v1.0.0
          </span>
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[20px] p-5 shadow-sm text-center">
          <div className="mx-auto size-[76px] rounded-[18px] overflow-hidden border border-[#e2e8f0] mb-4 relative">
            <Image
              src="/icons/icon-192.png"
              alt="Logo Fiscycle"
              fill
              unoptimized
              className="object-cover"
            />
          </div>
          <h1 className="text-[22px] font-bold text-[#1A365D]">
            Aplikasi Fiscycle (PWA)
          </h1>
          <p className="text-[13px] text-[#64748b] mt-1.5 leading-relaxed">
            Pasang Fiscycle ke layar utama HP atau desktop untuk pengalaman layar penuh tanpa bar browser dan akses cepat telemetri kolam IoT.
          </p>

          <div className="mt-5">
            {isStandalone || installedNow ? (
              <div className="p-4 rounded-[14px] bg-[#ecfdf5] border border-[#bbf7d0] text-[#065f46] flex flex-col items-center gap-2">
                <CheckCircle2 className="size-6 text-[#10b981]" />
                <p className="text-[13px] font-bold">
                  Fiscycle sudah terpasang / berjalan sebagai PWA
                </p>
                <Link
                  href="/auth/login"
                  className="mt-1 h-10 px-5 rounded-[10px] bg-[#00629b] text-white text-[13px] font-bold inline-flex items-center justify-center"
                >
                  Masuk ke Workspace
                </Link>
              </div>
            ) : deferredPrompt ? (
              <button
                type="button"
                onClick={handleInstall}
                className="w-full h-12 rounded-[12px] bg-[#00629b] hover:bg-[#004f7d] text-white text-[14px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-sm"
              >
                <Download className="size-4" />
                <span>Install Fiscycle Sekarang</span>
              </button>
            ) : isIos ? (
              <div className="text-left p-4 rounded-[14px] bg-[#f4f7fa] border border-[#dbe7f0] space-y-2.5">
                <p className="text-[13px] font-bold text-[#1A365D] flex items-center gap-1.5">
                  <Smartphone className="size-4 text-[#00629b]" />
                  Cara Pasang di iPhone / iPad (Safari)
                </p>
                <ol className="text-[12px] text-[#475569] space-y-1.5 list-decimal list-inside">
                  <li>
                    Ketuk ikon <Share className="inline size-3.5 text-[#00629b]" />{' '}
                    <strong>Bagikan (Share)</strong> di bilah bawah Safari.
                  </li>
                  <li>
                    Pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong>.
                  </li>
                  <li>
                    Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="text-left p-4 rounded-[14px] bg-[#f4f7fa] border border-[#dbe7f0] space-y-2.5">
                <p className="text-[13px] font-bold text-[#1A365D] flex items-center gap-1.5">
                  <MonitorSmartphone className="size-4 text-[#00629b]" />
                  Cara Pasang dari Browser
                </p>
                <ul className="text-[12px] text-[#475569] space-y-1.5 list-disc list-inside">
                  <li>
                    <strong>Android (Chrome):</strong> ketuk menu <strong>⋮</strong> lalu pilih{' '}
                    <strong>Install app / Tambahkan ke layar utama</strong>.
                  </li>
                  <li>
                    <strong>Desktop (Chrome / Edge):</strong> klik ikon{' '}
                    <strong>Install Fiscycle</strong> di sisi kanan bilah alamat.
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 text-[12px]">
          <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-3.5">
            <Smartphone className="size-4 text-[#00629b] mb-1.5" />
            <p className="font-bold text-[#173251]">Standalone Mode</p>
            <p className="text-[#64748b] mt-0.5 leading-snug">
              Tampil seperti aplikasi native tanpa URL bar browser.
            </p>
          </div>
          <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-3.5">
            <Wifi className="size-4 text-[#0d9488] mb-1.5" />
            <p className="font-bold text-[#173251]">Offline Guard</p>
            <p className="text-[#64748b] mt-0.5 leading-snug">
              Halaman fallback otomatis saat sinyal tambak terputus.
            </p>
          </div>
        </div>
      </div>

      <div className="pt-6 text-center">
        <Link
          href="/auth/login"
          className="text-[13px] font-bold text-[#00629b] hover:underline"
        >
          Lanjutkan ke Halaman Masuk →
        </Link>
      </div>
    </div>
  );
}
