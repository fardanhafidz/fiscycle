'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AdminMobileRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/dashboard');
  }, [router]);

  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-6 text-sm text-[#64748b]">
      Mengalihkan ke Control Tower Admin...
    </div>
  );
}
