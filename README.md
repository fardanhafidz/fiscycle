<div align="center">
  <img src="public/icons/icon-512.png" alt="Logo Fiscycle" width="112" />

  <h1 align="center">FISCYCLE</h1>

  <p>
    <strong>Platform Ekosistem Akuakultur Sirkular Cerdas Berbasis IoT, Biokonversi BSF &amp; AI</strong>
  </p>

  <p>
    Ekosistem web PWA dan API terintegrasi untuk menghubungkan tambak budidaya ikan, pemantauan kualitas air ESP32 real-time, biokonversi limbah organik BSF, serta penyerapan hasil panen B2B dan B2C.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
    <img src="https://img.shields.io/badge/React-19-20232A?style=flat&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5-1E293B?style=flat&logo=typescript&logoColor=3178C6" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-0F172A?style=flat&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Neon-PostgreSQL-0F172A?style=flat&logo=postgresql&logoColor=00E599" alt="Neon PostgreSQL" />
    <img src="https://img.shields.io/badge/PWA-Standalone-00629B?style=flat&logo=pwa&logoColor=white" alt="PWA Standalone" />
  </p>
  <p>
    <img src="https://img.shields.io/badge/IoT-Supabase_%26_Firebase-1E293B?style=flat&logo=firebase&logoColor=FFCA28" alt="IoT Supabase and Firebase" />
    <img src="https://img.shields.io/badge/AI_Service-FastAPI_%2B_Fallback-0F172A?style=flat&logo=fastapi&logoColor=009688" alt="FastAPI AI" />
    <img src="https://img.shields.io/badge/pnpm-12-1E293B?style=flat&logo=pnpm&logoColor=F69220" alt="pnpm 12" />
    <img src="https://img.shields.io/badge/Deploy-Vercel_prod-000000?style=flat&logo=vercel&logoColor=white" alt="Vercel Production" />
  </p>

  <p>
    <a href="#tentang">Tentang</a> •
    <a href="#arsitektur">Arsitektur</a> •
    <a href="#fitur-utama-per-user">Fitur Utama</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#persyaratan">Persyaratan</a> •
    <a href="#instalasi">Instalasi</a> •
    <a href="#dokumentasi--kredit">Dokumentasi &amp; Kredit</a>
  </p>
</div>

---

## Tentang

**Fiscycle** (*"Dari limbah menjadi sumber daya"*) menjembatani limbah organik rumah tangga/restoran (**B2C/B2B**), budidaya larva *Black Soldier Fly* (**BSF**) sebagai pakan alternatif berprotein tinggi, dan kolam budidaya ikan (**Mitra Tambak**) yang dipantau oleh sensor **ESP32** secara real-time.

- **Live Web & PWA:** [https://fiscycle.com](https://fiscycle.com)
- **Halaman Install PWA (Mobile & Desktop):** [https://fiscycle.com/install](https://fiscycle.com/install)
- **Rilis Versi:** [GitHub Releases (`v1.0.0`)](https://github.com/fardanhafidz/fiscycle/releases)

---

## Arsitektur

### Diagram Alur Sistem

```mermaid
flowchart LR
  subgraph IoT["Perangkat Lapangan (ESP32)"]
    SUP["Supabase Telemetry<br/>(B40 & Ponorogo 3-4)"]
    FB["Firebase RTDB<br/>(Trubus Jaya & Ponorogo 1-2)"]
  end

  subgraph Client["Fiscycle PWA (Next.js App Router)"]
    MOB["Mobile PWA Standalone<br/>/ • /install • /mitra • /b2b • /b2c"]
    WEB["Web Console & Portal<br/>/admin • /desktop"]
    SW["Service Worker (/sw.js)<br/>Network-First + /offline.html"]
  end

  subgraph Core["Next.js Server & API Layer"]
    PROXY["Edge Proxy (proxy.ts)<br/>HMAC-SHA256 Session Guard"]
    API["REST API Routes (/api/*)<br/>Auth • Workspace • IoT • BSF • Commerce"]
    AI["AI Bridge (/api/ai/*)<br/>FastAPI Azure + Deterministic Fallback"]
  end

  DB[("Neon PostgreSQL<br/>21 Tabel Operasional & Registry")]

  MOB --> PROXY
  WEB --> PROXY
  Client -.-> SW
  PROXY --> API
  API --> DB
  API --> SUP
  API --> FB
  API --> AI
```

### Strategi Routing & PWA Mobile-First

| Rute | Perilaku & Pengalaman Pengguna | Proteksi Server (`proxy.ts`) |
|---|---|---|
| `/` | Halaman masuk portal dengan `PwaAutoResume`: jika sesi cookie valid, langsung redirect ke dashboard role masing-masing tanpa layar splash ulang. | Publik |
| `/install` | Halaman khusus instalasi PWA (*1-tap install* Android/Chrome, panduan iOS Safari *Share → Add to Home Screen*, dan status standalone). | Publik |
| `/auth/*` | Login email/HP + password (`scrypt`), registrasi multi-role, dan alur verifikasi token/OTP Mitra. | Publik |
| `/mitra/*` | Workspace mobile-first petambak (telemetri kolam real-time, BSF, panen, perangkat). Pada browser mobile non-standalone, banner instalasi PWA muncul non-intrusif di rute masuk. | Cookie `fiscycle_session` |
| `/b2b/*` & `/b2c/*` | Portal pengadaan ikan Horeka, marketplace ritel, setoran sampah organik, dan dompet poin sirkular. | Cookie `fiscycle_session` |
| `/admin/*` & `/desktop/*` | Command center admin (CRM mitra, verifikasi limbah, logistik suplai) dan portal analitik layar lebar. | Cookie `fiscycle_session` |

---

## Fitur Utama per User

| Role | Garis Besar Fitur |
|---|---|
| **Mitra Tambak** (`/mitra/*`, `/desktop/*`) | Monitoring sensor air ESP32 real-time (`pH`, suhu, `TDS`, kekeruhan) dari Supabase & Firebase, prediksi kualitas air & rekomendasi AI 30–120 menit, manajemen siklus & pakan, biokonversi BSF + sampling kamera, serta pemenuhan penawaran panen B2B. |
| **B2B Horeka** (`/b2b/*`) | Pengadaan ikan grosir berdasarkan ukuran & jadwal pengiriman, pelacakan status pesanan hingga panen, setoran limbah dapur restoran terintegrasi, dan penukaran poin sirkular. |
| **B2C Rumah Tangga** (`/b2c/*`) | Marketplace ikan segar lokal hasil budidaya sirkular, checkout dengan potongan Eco-Points, serta penjadwalan setor/jemput sampah organik rumah tangga. |
| **Admin Operations** (`/admin/*`) | *Control tower* nasional: pipeline CRM & penerbitan token Mitra, verifikasi penimbangan sampah & alokasi ke batch BSF, orkestrasi pasokan B2B ke kolam Mitra, serta pusat eskalasi SLA. |

---

## Tech Stack

| Lapisan | Teknologi |
|---|---|
| **Frontend & PWA** | Next.js `16.4.4` (App Router + Turbopack), React `19.3.0`, TypeScript `5`, Tailwind CSS `4`, shadcn/Base UI, Lucide React, Recharts, Zustand `5` (persist), Sonner, `qrcode.react`, Web App Manifest + Custom Service Worker (`/sw.js`) |
| **Backend & Keamanan** | Next.js Route Handlers (`/api/*`), `proxy.ts` HMAC-SHA256 session cookie verification (`HttpOnly`, `SameSite=Lax`), password hashing `node:crypto` `scrypt` + `timingSafeEqual` |
| **Database & Telemetri IoT** | Neon Serverless PostgreSQL (`@neondatabase/serverless`, 21 tabel), Supabase REST Adapter, Firebase Realtime Database REST Adapter |
| **AI & Forecasting** | Integrasi FastAPI (`fiscycle-model-ai`) melalui BFF `/api/ai/*` (prediksi kualitas air, pertumbuhan BSF B1, analisis foto larva, supply matching) dengan *deterministic fallback* |
| **Tooling & Deployment** | `pnpm 12`, ESLint 9, Vercel (auto-deploy khusus branch `prod` via `vercel.json`) |

---

## Persyaratan

- **Node.js** `>= 20.19 LTS` *(disarankan untuk `pnpm user:set` & build Next.js 16; `node scripts/seed.mjs` kompatibel sejak Node 18+)*
- **pnpm** `12.x` (`corepack enable` atau `npm i -g pnpm`)
- **Database Neon PostgreSQL** (1 project aktif)
- **Variabel Lingkungan** (salin dari [`.env.example`](.env.example) ke `.env.local`):

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | Ya | Connection string *pooled* Neon PostgreSQL (`?sslmode=require`) |
| `SESSION_SECRET` | Ya | Kunci HMAC penandatangan cookie sesi (minimal 32 karakter acak) |
| `FISCYCLE_DEMO_USER_ID` | Opsional | UUID akun Mitra default untuk script seeder (`00000000-0000-4000-8000-000000000001`) |
| `FISCYCLE_AI_URL` | Opsional | Base URL microservice FastAPI (`fiscycle-model-ai`); kosong = mode `DETERMINISTIC_FALLBACK` |
| `FISCYCLE_AI_TOKEN` | Opsional | Bearer token otorisasi microservice AI |

---

## Instalasi

### 1. Setup & Menjalankan di Lokal

```bash
# 1. Clone repository
git clone https://github.com/fardanhafidz/fiscycle.git
cd fiscycle

# 2. Pasang dependensi
pnpm install

# 3. Salin template env lalu lengkapi kredensial Neon & SESSION_SECRET
cp .env.example .env.local

# 4. Inisialisasi skema (21 tabel) & isi data seeder
pnpm db:seed
# Opsional: hapus data users & pools lama lalu seed ulang
# pnpm db:seed:wipe

# 5. Jalankan server pengembangan
pnpm dev
```

Aplikasi berjalan di [http://localhost:3000](http://localhost:3000). Perintah verifikasi lain: `pnpm typecheck`, `pnpm lint`, dan `pnpm build`.

### 2. Memasang Fiscycle sebagai Aplikasi PWA

- **Android (Chrome / Edge):** Buka [https://fiscycle.com](https://fiscycle.com) atau [https://fiscycle.com/install](https://fiscycle.com/install), ketuk tombol **Pasang / Install Aplikasi Fiscycle** pada banner bawah (atau menu `⋮` → *Install app*).
- **iOS (Safari):** Buka [https://fiscycle.com/install](https://fiscycle.com/install), ketuk ikon **Bagikan (Share)** → **Tambah ke Layar Utama (Add to Home Screen)** → **Tambah**.
- **Desktop (Chrome / Edge):** Klik ikon **Install** di sisi kanan bilah alamat browser.

### 3. Database Seeder & Akun Pengujian

Password default seluruh akun seeder: **`fiscycle123`**

| Role | Email | Password | Nama | Redirect Login |
|---|---|---|---|---|
| `mitra` | `mitra@fiscycle.com` | `fiscycle123` | Budi Santoso (Mitra) | `/mitra/dashboard` |
| `b2b` | `b2b@fiscycle.com` | `fiscycle123` | Hendro Wijaya (B2B) | `/b2b/dashboard` |
| `b2c` | `b2c@fiscycle.com` | `fiscycle123` | Sari Wulandari (B2C) | `/b2c/marketplace` |
| `admin` | `admin@fiscycle.com` | `fiscycle123` | Andi Pratama (Admin) | `/admin/dashboard` |

Akun `mitra@fiscycle.com` otomatis terhubung ke **9 kolam hardware IoT real**:

| # | Nama Kolam | Grup Lokasi | Platform Sumber |
|---|---|---|---|
| 1 | `Kolam B40 1` | `b40` | `supabase` |
| 2 | `Kolam B40 2` | `b40` | `supabase` |
| 3 | `Trubus Jaya 1` | `trubus` | `firebase` |
| 4 | `Trubus Jaya 2` | `trubus` | `firebase` |
| 5 | `Trubus Jaya 3` | `trubus` | `firebase` |
| 6 | `Ponorogo 1` | `ponorogo` | `firebase` |
| 7 | `Ponorogo 2` | `ponorogo` | `firebase` |
| 8 | `Kolam Ponorogo 3` | `ponorogo` | `supabase` |
| 9 | `Kolam Ponorogo 4` | `ponorogo` | `supabase` |

*(Alur deployment: commit di `master`, lalu merge ke branch `prod` untuk memicu production build di Vercel.)*

---

## Dokumentasi & Kredit

### Indeks Dokumen Proyek

- [Changelog Rilis (`CHANGELOG.md`)](CHANGELOG.md)
- [Audit Produksi & Master TODO](.specs/PRODUCTION_TODO_AUDIT.md)
- [Spesifikasi Kebutuhan (`.specs/requirements.md`)](.specs/requirements.md)
- [Arsitektur & Desain Sistem (`.specs/design.md`)](.specs/design.md)
- [Design Tokens & Panduan Visual (`.specs/designs_token.md`)](.specs/designs_token.md)
- [Daftar Tugas & Slicing Tracker (`.specs/tasks.md`)](.specs/tasks.md) • [Slicing Tracker](.specs/slicing_tracker.md) • [Revisions](.specs/revisions.md)
- [Skema Database SQL (`db/schema.sql`)](db/schema.sql) • [SQL Seeder (`db/seed.sql`)](db/seed.sql)

### Kredit & Kolaborasi

Proyek ini dibangun atas kolaborasi:

- **Tim Fiscycle** — Pengembangan platform web PWA, backend API, integrasi AI, dan arsitektur ekonomi sirkular.
- **Lelego** — Kolaborasi pengembangan ekosistem akuakultur cerdas.
- **HIVITS** — Dukungan teknologi dan inovasi perangkat keras lapangan.
- **Tim Riset Institut Teknologi Sepuluh Nopember (ITS)** — Riset, validasi teknis, dan pengembangan sistem akuakultur & IoT.
- **Mitra Tambak di Jawa Timur** — Mitra petambak lapangan (*B40, Trubus Jaya, Ponorogo*) atas penyediaan data kolam real-time dan validasi operasional budidaya.

Tertarik untuk berkontribusi, berkolaborasi, atau melakukan integrasi lebih lanjut? Silakan hubungi **Fardan Hafidz** melalui email: [muhfardanhafidz@gmail.com](mailto:muhfardanhafidz@gmail.com).
