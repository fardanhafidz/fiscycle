'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useMitraStore } from '@/store/useMitraStore';
import { useB2BCartStore } from '@/store/useB2BCartStore';

const EXACT_TITLES: Record<string, string> = {
  '/': 'Masuk Portal',
  '/install': 'Pasang Aplikasi PWA',
  '/auth/login': 'Masuk',
  '/auth/register': 'Daftar Akun',
  '/auth/register/role': 'Pilih Peran Akun',
  '/auth/mitra': 'Portal Mitra Tambak',
  '/auth/mitra/apply': 'Pengajuan Mitra Tambak',
  '/auth/mitra/apply/success': 'Pengajuan Mitra Terkirim',
  '/auth/mitra/apply/status': 'Status Pengajuan Mitra',
  '/auth/mitra/token': 'Verifikasi Token Kemitraan',
  '/auth/mitra/verify': 'Verifikasi OTP Mitra',
  '/mitra': 'Beranda Mitra Tambak',
  '/mitra/dashboard': 'Beranda Mitra Tambak',
  '/mitra/onboarding': 'Selamat Datang Mitra',
  '/mitra/onboarding/business': 'Profil Usaha Tambak',
  '/mitra/onboarding/ponds': 'Setup Kolam Awal',
  '/mitra/onboarding/installation': 'Jadwal Instalasi IoT',
  '/mitra/onboarding/status': 'Status Instalasi IoT',
  '/mitra/onboarding/activate': 'Aktivasi Workspace Mitra',
  '/mitra/farms': 'Tambak Saya',
  '/mitra/ponds': 'Daftar Kolam & Ikan',
  '/mitra/ponds/new': 'Tambah Kolam Baru',
  '/mitra/cycles': 'Siklus Budidaya',
  '/mitra/feed': 'Pakan & Pertumbuhan',
  '/mitra/production': 'Ringkasan Produksi',
  '/mitra/bsf': 'BSF & Ekonomi Sirkular',
  '/mitra/bsf/new': 'Buat Batch BSF Baru',
  '/mitra/bsf/waste': 'Setor Sampah Biopond',
  '/mitra/bsf/camera': 'Sampling Kamera AI',
  '/mitra/bsf/allocate': 'Alokasi Pakan Maggot',
  '/mitra/devices': 'Perangkat & Sensor IoT',
  '/mitra/harvest': 'Pasar & Penjualan Panen',
  '/mitra/harvest/fulfill': 'Penuhi Supply Buyer',
  '/mitra/insights': 'Insight & Rekomendasi AI',
  '/mitra/reports': 'Laporan Tambak',
  '/mitra/profile': 'Profil & Tambak Saya',
  '/b2b': 'Beranda B2B Horeka',
  '/b2b/dashboard': 'Beranda B2B Horeka',
  '/b2b/procurement': 'Katalog & Pengadaan Ikan',
  '/b2b/orders': 'Pesanan & Lacak B2B',
  '/b2b/waste': 'Kontribusi Limbah Sirkular',
  '/b2b/profile': 'Dompet & Profil B2B',
  '/b2b/wallet': 'Dompet Poin B2B',
  '/b2c': 'Pasar Ikan Segar',
  '/b2c/marketplace': 'Pasar Ikan Segar',
  '/b2c/checkout': 'Keranjang & Checkout',
  '/b2c/orders': 'Pesanan Rumah Tangga',
  '/b2c/waste': 'Setor Sampah Organik',
  '/b2c/wallet': 'Dompet Eco-Points',
  '/b2c/points': 'Dompet Eco-Points',
  '/b2c/profile': 'Profil Rumah Tangga',
  '/admin': 'Control Tower Admin',
  '/admin/dashboard': 'Control Tower Admin',
  '/admin/leads': 'Verifikasi Mitra & CRM',
  '/admin/supply': 'Orkestrasi Logistik & Suplai',
  '/admin/waste': 'Verifikasi Limbah & BSF',
  '/admin/escalation': 'Pusat Eskalasi & SLA',
  '/admin/analytics': 'Analitik Sirkular',
  '/admin/farms': 'Monitoring Tambak Nasional',
  '/admin/mobile': 'Admin Portal',
  '/desktop/dashboard': 'Dashboard Desktop Mitra',
  '/desktop/farms': 'Kolam & Tambak Desktop',
  '/desktop/cycles': 'Siklus Budidaya Desktop',
  '/desktop/feed': 'Pakan & Pertumbuhan Desktop',
  '/desktop/bsf': 'BSF & Sirkular Desktop',
  '/desktop/harvest': 'Pasar & Penjualan Desktop',
  '/desktop/devices': 'Perangkat IoT Desktop',
  '/desktop/reports': 'Laporan & Analitik Desktop',
  '/desktop/reports/production': 'Laporan Produksi Desktop',
  '/desktop/production': 'Ringkasan Produksi Desktop',
  '/desktop/insights': 'Insight & Rekomendasi Desktop',
};

export function DocumentTitleSync() {
  const pathname = usePathname() || '/';
  const ponds = useMitraStore((s) => s.ponds);
  const farmName = useMitraStore((s) => s.farm.name);
  const retailCatalog = useB2BCartStore((s) => s.retailCatalog);

  useEffect(() => {
    let context = EXACT_TITLES[pathname];

    if (!context) {
      if (pathname.startsWith('/mitra/ponds/') || pathname.startsWith('/desktop/ponds/')) {
        const pondId = pathname.split('/').pop() || '';
        const pond = ponds.find((p) => p.id === pondId);
        context = pond ? `Detail ${pond.name}` : 'Detail Kolam';
      } else if (pathname.startsWith('/mitra/farms/')) {
        context = farmName ? `Detail ${farmName}` : 'Detail Tambak';
      } else if (pathname.startsWith('/mitra/harvest/offers/')) {
        const offerId = pathname.split('/').pop() || '';
        context = offerId ? `Penawaran ${offerId}` : 'Detail Penawaran Panen';
      } else if (pathname.startsWith('/b2c/products/')) {
        const productId = pathname.split('/').pop() || '';
        const product = retailCatalog.find((p) => p.id === productId);
        context = product ? product.name : 'Detail Produk Ikan';
      } else if (pathname.startsWith('/b2c/farms/')) {
        const raw = pathname.split('/').pop() || '';
        const decoded = raw ? decodeURIComponent(raw) : '';
        context = decoded ? `Tambak ${decoded}` : 'Detail Tambak Mitra';
      } else {
        context = 'Portal Ekosistem Perikanan';
      }
    }

    document.title = `${context} - Fiscycle`;
  }, [pathname, ponds, farmName, retailCatalog]);

  return null;
}
