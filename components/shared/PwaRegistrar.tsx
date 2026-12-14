'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISS_KEY = 'fiscycle_pwa_banner_dismissed';
const ENTRY_ROUTES = new Set(['/', '/auth/login', '/auth/register']);

function detectMobileOrTablet(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    window.innerWidth < 1024 ||
    /android|iphone|ipad|ipod|mobile|tablet/i.test(ua)
  );
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function detectIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iphone|ipad|ipod/i.test(ua);
  const isWebKit = /webkit/i.test(ua);
  const isAltBrowser = /crios|fxios|edgios|opios/i.test(ua);
  return isIos && isWebKit && !isAltBrowser;
}

export function PwaRegistrar() {
  const pathname = usePathname() || '/';
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }

    const standalone = detectStandalone();
    const mobile = detectMobileOrTablet();
    const ios = detectIosSafari();
    const wasDismissed =
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(DISMISS_KEY) === '1';

    setIsStandalone(standalone);
    setIsMobile(mobile);
    setIsIosSafari(ios);
    setDismissed(wasDismissed);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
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

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setIsStandalone(true);
    }
    setDeferredPrompt(null);
  };

  const canShowOnRoute = ENTRY_ROUTES.has(pathname);
  const hasInstallPath = Boolean(deferredPrompt) || isIosSafari;

  if (isStandalone || !isMobile || dismissed || !canShowOnRoute || !hasInstallPath) {
    return null;
  }

  return (
    <div className="fixed bottom-4 inset-x-0 z-50 px-3 flex justify-center pointer-events-none">
      <div className="w-full max-w-[366px] pointer-events-auto bg-white/95 backdrop-blur-md border border-[#cfe0ec] rounded-[16px] shadow-[0_10px_30px_rgba(26,54,93,0.16)] p-3 flex items-center gap-3">
        <Image
          src="/icons/icon-192.png"
          alt="Fiscycle PWA"
          width={44}
          height={44}
          unoptimized
          className="rounded-[11px] shrink-0 border border-[#e6eff5]"
        />
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-bold text-[#173251] leading-tight">
            Pasang Aplikasi Fiscycle
          </p>
          {deferredPrompt ? (
            <p className="text-[11px] text-[#5c7288] mt-0.5 leading-snug">
              Akses penuh tanpa bar browser langsung dari layar utama.
            </p>
          ) : (
            <p className="text-[11px] text-[#5c7288] mt-0.5 leading-snug">
              Ketuk <Share className="inline size-3 text-[#00629b]" /> lalu{' '}
              <span className="font-semibold text-[#173251]">Tambah ke Layar Utama</span>.
            </p>
          )}
        </div>
        {deferredPrompt ? (
          <button
            type="button"
            onClick={handleInstallClick}
            className="shrink-0 h-9 px-3 rounded-[10px] bg-[#00629b] hover:bg-[#004f7d] text-white text-[12px] font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="size-3.5" />
            <span>Pasang</span>
          </button>
        ) : (
          <Link
            href="/install"
            className="shrink-0 h-9 px-3 rounded-[10px] bg-[#00629b] hover:bg-[#004f7d] text-white text-[12px] font-bold inline-flex items-center cursor-pointer transition-colors"
          >
            Panduan
          </Link>
        )}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Tutup banner instalasi"
          className="shrink-0 size-7 rounded-full flex items-center justify-center text-[#64748b] hover:bg-[#f1f5f9] cursor-pointer"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
