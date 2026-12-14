'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ArrowLeft, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/store/useAuthStore';
import { hydrateWorkspace } from '@/lib/hydrateWorkspace';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next');
  const signInServerUser = useAuthStore((s) => s.signInServerUser);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Forgot password inline panel
  const [showForgot, setShowForgot] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  const handleManualLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error('Masukkan email atau nomor HP');
      return;
    }
    if (!password) {
      toast.error('Masukkan kata sandi');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier, password }),
      });
      const data = await res.json();
      if (!res.ok || !data?.user) {
        toast.error(data?.error ?? 'Email atau kata sandi salah');
        return;
      }

      const defaultRoute = signInServerUser(data.user);
      await hydrateWorkspace(true);
      toast.success('Berhasil masuk! Mengalihkan...');
      const safeNext =
        nextPath && nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : defaultRoute;
      router.push(safeNext);
    } catch {
      toast.error('Tidak dapat menghubungi server');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      toast.error('Masukkan email akun Anda');
      return;
    }
    if (resetNewPass.length < 8) {
      toast.error('Kata sandi baru minimal 8 karakter');
      return;
    }

    setIsResetting(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: resetEmail, newPassword: resetNewPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data?.error || 'Gagal memperbarui kata sandi');
        return;
      }
      toast.success(data.message || 'Kata sandi diperbarui');
      setShowForgot(false);
      setIdentifier(resetEmail);
      setResetNewPass('');
    } catch {
      toast.error('Tidak dapat menghubungi server');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div
      className="w-full min-h-screen bg-white flex flex-col justify-between select-none"
      data-node-id="9:2562"
      data-name="Masuk ke Fiscycle"
    >
      <div>
        {/* Top Navigation Header */}
        <div
          className="h-[66px] px-[22px] flex items-center justify-between border-b border-[#f3f6f8]"
          data-node-id="9:2569"
          data-name="Navigation"
        >
          <Link
            href="/"
            className="size-[24px] flex items-center justify-center text-[#283d55] hover:opacity-75 transition-opacity"
            data-node-id="9:2831"
          >
            <ArrowLeft className="size-[18px]" />
          </Link>

          <div className="flex items-center justify-center" data-node-id="9:2571">
            <div className="relative w-[87px] h-[36px]">
              <Image
                src="/images/logo-header.png"
                alt="Fiscycle"
                fill
                priority
                unoptimized
                className="object-contain"
              />
            </div>
          </div>

          <div className="size-[24px]" />
        </div>

        {/* Introduction Text */}
        <div className="px-[22px] pt-[24px] text-center" data-node-id="437:1169">
          <h1 className="font-bold text-[23px] text-[#0f172a] leading-[1.18] font-sans">
            Masuk ke Fiscycle
          </h1>
          <p className="font-normal text-[13px] text-[#64748b] leading-[1.4] font-sans mt-[8px]">
            Masuk menggunakan akun Mitra Tambak, Pembeli B2B, Rumah Tangga (B2C), atau Admin.
          </p>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleManualLogin} className="mt-[24px] px-[22px] flex flex-col gap-[20px]">
          <div className="flex flex-col gap-[7px]">
            <label htmlFor="identifier" className="font-bold text-[14px] text-[#0f172a] font-sans">
              Email atau Nomor HP
            </label>
            <div className="bg-[#f4f7fa] border border-transparent flex gap-[10px] h-[48px] items-center px-[12px] rounded-[12px] w-full focus-within:bg-white focus-within:border-[#00629b] focus-within:ring-1 focus-within:ring-[#00629b]/20 transition-all">
              <Mail className="size-[17px] text-[#64748b] shrink-0" />
              <input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Masukkan email atau nomor HP"
                className="flex-1 bg-transparent text-[13px] text-[#0f172a] placeholder:text-[#64748b] outline-none font-sans"
              />
            </div>
          </div>

          <div className="flex flex-col gap-[7px]">
            <label htmlFor="password" className="font-bold text-[14px] text-[#0f172a] font-sans">
              Kata Sandi
            </label>
            <div className="bg-[#f4f7fa] border border-transparent flex gap-[10px] h-[48px] items-center px-[12px] rounded-[12px] w-full focus-within:bg-white focus-within:border-[#00629b] focus-within:ring-1 focus-within:ring-[#00629b]/20 transition-all">
              <Lock className="size-[17px] text-[#64748b] shrink-0" />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="flex-1 bg-transparent text-[13px] text-[#0f172a] placeholder:text-[#64748b] outline-none font-sans"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-[#64748b] hover:text-[#0f172a] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="size-[17px]" /> : <Eye className="size-[17px]" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <label htmlFor="rememberMe" className="flex items-center gap-[7px] cursor-pointer select-none">
              <input
                id="rememberMe"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="size-[18px] rounded-[3px] border-[#afbbc8] text-[#00629b] focus:ring-[#00629b] cursor-pointer"
              />
              <span className="font-normal text-[12px] text-[#0f172a] font-sans">Ingat saya</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setResetEmail(identifier);
                setShowForgot((v) => !v);
              }}
              className="font-bold text-[12px] text-[#00629b] hover:underline font-sans cursor-pointer"
            >
              Lupa kata sandi?
            </button>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="bg-[#00629b] border border-[#00629b] flex items-center justify-center h-[49px] rounded-[12px] w-full text-white font-bold text-[16px] hover:bg-[#004f7d] active:scale-[0.99] transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            {isLoading ? 'Memuat...' : 'Masuk'}
          </button>
        </form>

        {showForgot && (
          <form
            onSubmit={handleResetPassword}
            className="mt-5 mx-[22px] p-4 rounded-xl bg-[#f8fafc] border border-[#e2e8f0] space-y-3"
          >
            <p className="text-[13px] font-bold text-[#0f172a]">Atur Ulang Kata Sandi</p>
            <input
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="Email terdaftar"
              className="w-full h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-[13px] outline-none focus:border-[#00629b]"
            />
            <input
              type="password"
              value={resetNewPass}
              onChange={(e) => setResetNewPass(e.target.value)}
              placeholder="Kata sandi baru (min. 8 karakter)"
              className="w-full h-10 px-3 rounded-lg bg-white border border-[#cbd5e1] text-[13px] outline-none focus:border-[#00629b]"
            />
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={isResetting}
                className="flex-1 h-9 rounded-lg bg-[#00629b] text-white text-[12px] font-bold cursor-pointer disabled:opacity-50"
              >
                {isResetting ? 'Menyimpan...' : 'Simpan Sandi Baru'}
              </button>
              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="px-3 h-9 rounded-lg bg-white border border-[#e2e8f0] text-[12px] font-semibold text-[#64748b] cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer Area */}
      <div className="mt-[24px] pb-[28px] flex flex-col items-center gap-[12px]">
        <p className="font-normal text-[13px] text-[#748397] text-center font-sans">
          Belum punya akun?{' '}
          <Link href="/auth/register" className="font-bold text-[#2687af] hover:underline">
            Daftar sekarang
          </Link>
        </p>
        <p className="font-normal text-[12px] text-[#748397] text-center font-sans">
          Calon Mitra Tambak?{' '}
          <Link href="/auth/mitra" className="font-bold text-[#008d91] hover:underline">
            Ajukan Kemitraan / Aktivasi Token
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-[#64748b]">Memuat halaman masuk...</div>}>
      <LoginForm />
    </Suspense>
  );
}
