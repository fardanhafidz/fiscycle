# Fiscycle — Audit Menyeluruh & Master TODO Menuju 100% Works di Production

> **Tanggal Pembaruan Audit:** 14 Desember 2026  
> **Branching & Repo:** `master` (dev/debugging, auto-deploy nonaktif via `vercel.json`) & `prod` (production deploy branch, commit `67666f9`)  
> **Status Build & Verifikasi:** `tsc --noEmit` EXIT 0, `pnpm build` EXIT 0 (111 routes + `proxy.ts`), E2E smoke test 4 role (`mitra`, `b2b`, `b2c`, `admin`) `ALL_PASS`, Vercel Runtime Errors (7d): `0`  
> **Env Vars Vercel (`prj_TiCAe50UIDAUcSMNnlKb7sB1rUE3`):** `DATABASE_URL`, `SESSION_SECRET`, `FISCYCLE_AI_URL`, `FISCYCLE_AI_TOKEN` sudah terpasang di Production  
> **Neon DB (`round-rice-77880984` / `fiscycle`):** 21 tabel aktif & terseed via `scripts/seed.mjs`

---

## Ringkasan Progres — Apa yang Sudah Beres vs Sisa Gap

| Lapisan | Status Saat Ini | Sisa Gap Menuju 100% Production Works |
| :--- | :--- | :--- |
| **Database Neon (21 Tabel)** | Sudah terpadu & terseed (`users`, `farms`, `pools`, `orders`, `wallets`, dll.) | Tambah `password_reset_tokens` & PostgreSQL `SEQUENCE` / UUID untuk ID order/transaksi agar aman dari race condition |
| **Auth & Route Guard** | Login, register, `/api/auth/me`, HMAC cookie, `RoleGuard`, `proxy.ts` aktif | `forgot-password` masih belum pakai token verifikasi; password seeder masih default |
| **IoT Telemetri (`pools`)** | Membaca real-time dari Supabase & Firebase RTDB; `DO` & `Amonia` tampil `"Belum tersedia"` saat `null` | Perlu arsip periodik ke `iot_telemetry_logs`, manajemen device/kolam lengkap, dan probe DO/NH3 jika hardware tersedia |
| **AI Microservice & BFF** | 4 bug kontrak AI sudah diperbaiki & log tercatat di `ai_inference_logs`; berjalan dengan `DETERMINISTIC_FALLBACK` | Perlu auth guard + rate limit di `/api/ai/*` dan deploy `fiscycle-model-ai` ke Azure agar aktif `LIVE_FASTAPI` |
| **Transaksi & Pembayaran** | Checkout B2B/B2C, redeem poin, & waste point sudah persisten ke Neon | Harga/subtotal masih menerima nilai dari client; belum ada Payment Gateway & update status/tracking pesanan (`PATCH /api/orders/[id]`) |
| **Komunikasi OTP & Email** | Validasi token mitra & generate OTP 6 digit di `mitra_otp_codes` sudah jalan | Belum terhubung ke Email (Resend/SMTP) & WhatsApp/SMS gateway untuk pengiriman OTP/notifikasi nyata |
| **Upload Media** | Input file foto BSF kamera & setoran limbah sudah ada di UI | Belum ada endpoint upload ke Object Storage permanen (Vercel Blob / R2 / S3) untuk menyimpan foto nyata |
| **Deployment & CI/CD** | `vercel.json` membatasi auto-deploy hanya ke `prod`; env vars Vercel sudah lengkap | Deployment perdana branch `prod` belum di-trigger; belum ada automated CI test & SEO/OpenGraph |

---

## Master TODO Agar 100% Works di Production (Prioritas P0 → P3)

### P0 — Kritis Keamanan & Go-Live (Wajib Sebelum Publik / Juri)

- [ ] **1. Trigger Deploy Perdana Branch `prod` & Verifikasi Live Production (`fiscycle.com`):**
  - Pastikan **Production Branch** di Vercel Dashboard (`Settings → Git` / `Settings → Environments → Production`) sudah mengarah ke `prod`.
  - Tembak Deploy Hook URL (atau **Deployments → Create Deployment** untuk branch `prod`) untuk memunculkan build perdana `prod`.
  - Lakukan smoke test langsung di `https://fiscycle.com`: login 4 role, `/api/auth/me`, `/api/workspace/bootstrap`, dan `/api/pools/telemetry`.
- [ ] **2. Perbaiki Celah Keamanan `app/api/auth/forgot-password/route.ts` (CRITICAL):**
  - Saat ini endpoint langsung meng-update `password_hash` hanya dengan `email` + `newPassword` tanpa token verifikasi (rawan *account takeover* ke akun apa pun termasuk `admin`).
  - Wajib ubah menjadi alur 2 langkah: buat tabel `password_reset_tokens` (token ter-hash, expiry 15 menit, sekali pakai), kirim tautan/kode reset via email, lalu verifikasi token sebelum update `password_hash`.
- [ ] **3. Pasang Auth Guard & Rate Limiting pada Endpoint AI (`app/api/ai/*`):**
  - Endpoint `app/api/ai/bridge/route.ts`, `app/api/ai/bsf-photo/route.ts`, `app/api/ai/match-supply/route.ts`, dan `app/api/ai/recommend/[pondId]/route.ts` saat ini belum memanggil `getSessionUser()`.
  - Wajibkan sesi login aktif (`401` jika belum login) dan tambahkan rate limiting (Vercel Firewall / Upstash) agar publik tidak dapat menyalahgunakan endpoint, membanjiri `ai_inference_logs`, atau menguras kuota Azure AI.
- [ ] **4. Server-Side Pricing & ID/Transaksi Atomik di `app/api/orders/route.ts` & `app/api/waste/route.ts`:**
  - Jangan mempercayai `pricePerKgIdr` atau `subtotalIdr` dari body request client di `POST /api/orders`; hitung ulang harga satuan & subtotal langsung dari database (`retail_products` / tarif server B2B).
  - Ganti pola `SELECT id` + `max + 1` untuk pembuatan ID `ORD-xxxx`, `PTX-xxxx`, dan `IN-xxxx` dengan PostgreSQL `SEQUENCE` atau `UUID`/`nanoid` di dalam transaksi DB (`BEGIN...COMMIT`) agar bebas *race condition* dan double-deduct poin/stok.
- [ ] **5. Hardening Kredensial Production:**
  - Ganti password default `fiscycle123` pada 4 akun seeder melalui `scripts/set-password.mjs` sebelum dibuka ke publik.
  - Pastikan `FISCYCLE_EXPOSE_DEV_OTP` **tidak** diset ke `true` di environment Production Vercel.
  - Jangan pernah menyimpan atau men-commit Deploy Hook URL ke repository Git.

### P1 — Integrasi Layanan Eksternal Nyata (Menghilangkan Fallback / Alur Manual)

- [ ] **6. Deploy Microservice AI (`fiscycle-model-ai`) ke Azure & Aktifkan Live Mode:**
  - Deploy service FastAPI `fiscycle-model-ai` ke Azure Container Apps / App Service.
  - Perbarui `FISCYCLE_AI_URL` & `FISCYCLE_AI_TOKEN` di `.env.local` dan Vercel Production.
  - Verifikasi `GET /api/ai/bridge` mengembalikan `mode: "LIVE_FASTAPI"` untuk model water quality, BSF B1/DSS, foto larva, dan supply matching.
- [ ] **7. Gateway Pengiriman OTP & Email Transaksional:**
  - `app/api/auth/mitra/token/route.ts` saat ini baru menyimpan kode 6 digit ke `mitra_otp_codes` tanpa mengirimkannya ke pengguna.
  - Integrasikan layanan Email (Resend / SMTP) untuk reset password, konfirmasi order, & notifikasi token mitra, serta gateway WhatsApp/SMS (Fonnte / Twilio / Meta WABA) untuk pengiriman OTP mitra secara nyata.
- [ ] **8. Object Storage Permanen untuk Upload Foto (Vercel Blob / Cloudflare R2 / S3):**
  - Tambahkan endpoint `POST /api/upload` (validasi MIME type & batas ukuran file).
  - Simpan URL foto permanen ke database untuk sampling kamera BSF (`app/(mobile)/mitra/bsf/camera/page.tsx` → `bsf_photo_samples`) dan foto bukti setoran limbah (`waste_contributions.photo_url`).
- [ ] **9. Payment Gateway untuk Checkout B2B & B2C (Midtrans / Xendit):**
  - Tambahkan siklus status pembayaran (`Menunggu Pembayaran` → `Dibayar`) agar checkout tidak langsung dianggap lunas.
  - Integrasikan Midtrans Snap / Xendit Invoice (QRIS / Virtual Account) beserta endpoint webhook terverifikasi `/api/webhooks/payment`.

### P2 — Kelengkapan Siklus CRUD & Operasional End-to-End

- [ ] **10. Update Status & Tracking Pesanan (`PATCH /api/orders/[id]`):**
  - Tambahkan endpoint `PATCH /api/orders/[id]` beserta kontrol UI di portal Admin/Mitra untuk menggeser status pesanan (`Menunggu Alokasi` → `Dialokasikan` → `Dikirim` → `Selesai` / `Dibatalkan`) dan mencatat nama kurir / nomor resi.
- [ ] **11. Lengkapi CRUD Modul Sekunder:**
  - **Tugas Tambak:** Tambah `POST /api/tasks` & `DELETE /api/tasks/[id]` (saat ini baru ada `PATCH /api/tasks/[id]`).
  - **Perangkat IoT:** Tambah `POST /api/devices` & `PATCH/DELETE /api/devices/[id]` untuk pairing/manajemen device baru (saat ini baru ada `POST /api/devices/[id]/calibrate`).
  - **Katalog Retail B2C:** Tambah `POST/PATCH/DELETE /api/products` agar Admin dapat menambah produk dan mengatur stok langsung dari UI.
  - **Operasional Lain:** Soft-delete kolam (`is_active = FALSE`), pencatatan hasil panen nyata (`harvest_logs`), serta manajemen buku alamat tersimpan untuk B2B/B2C.
- [ ] **12. Sinkronisasi Periodik Telemetri IoT ke Neon (`iot_telemetry_logs`):**
  - Tambahkan Vercel Schedule / Cron untuk menyalin pembacaan terbaru dari Supabase/Firebase ke `iot_telemetry_logs` di Neon agar grafik historis panjang, laporan PDF/CSV, dan input model AI tetap cepat meskipun endpoint sensor eksternal sedang lambat.
- [ ] **13. Integrasi Hardware Sensor DO & Amonia (Fase IoT Lanjutan):**
  - Saat ini UI sudah jujur menampilkan `"Belum tersedia"` ketika nilai DO & Amonia bernilai `null`.
  - Setelah probe DO & NH3 terpasang di lapangan, perbarui `lib/server/pools/adapters.ts`, kolom ambang pada tabel `pools`, dan evaluator `lib/telemetry.ts`.

### P3 — Kebersihan Codebase, SEO, PWA & Observabilitas

- [ ] **14. Hapus Dead Code & Rapikan Route Alias:**
  - Hapus folder `mocks/` (`mocks/seed.ts`, `mocks/seedAdminLeads.ts`, `mocks/seedMitraFarm.ts`, `mocks/seedUsersAndWallets.ts`, `mocks/seedWasteAndOrders.ts`) yang sudah tidak dipakai di runtime.
  - Tinjau 21 route alias redirect 1-baris (mis. `auth/mitra/gateway`, `mitra/onboarding/welcome`, `b2c/points`, `desktop/reports/production`) dan hapus alias yang tidak lagi diperlukan.
- [ ] **15. SEO, OpenGraph & PWA Polishing:**
  - Tambahkan `metadataBase` (`https://fiscycle.com`), `app/opengraph-image.png`, `app/robots.ts`, dan `app/sitemap.ts`.
  - Uji instalasi PWA di perangkat Android/iOS melalui `public/manifest.json` dan icon browser terbaru.
- [ ] **16. Monitoring & Automated CI Tests:**
  - Pasang error tracking (Sentry / alert Vercel Runtime Logs) serta Custom Metrics pada API kritis.
  - Tambahkan test suite otomatis (Vitest + Playwright untuk alur 4 role) di GitHub Actions yang berjalan pada setiap Pull Request menuju branch `prod`.

---

## Arsip Item yang Sudah Selesai (`[x]`)

- [x] **Neon DB Schema (`db/schema.sql`) & Unified Seeder (`scripts/seed.mjs`):** 21 tabel aktif di Neon `round-rice-77880984` (`users`, `farms`, `pools`, `farm_tasks`, `feed_logs`, `iot_devices`, `ai_insights`, `ai_inference_logs`, `bsf_batches`, `bsf_feed_allocations`, `bsf_photo_samples`, `waste_contributions`, `wallets`, `point_transactions`, `retail_products`, `orders`, `supply_allocation_offers`, `leads`, `mitra_otp_codes`, `mitra_onboarding_state`, `escalation_tickets`) terisi penuh & idempotent.
- [x] **Backend API Routes & Auth (`app/api/**` — 34 routes, `lib/server/**`, `proxy.ts`):** Auth login (email/HP + bcrypt/scrypt + role), register, `/api/auth/me`, logout, mitra apply/status/token/otp/onboarding, workspace bootstrap, ponds, tasks, devices/calibrate, bsf, waste/verify/reject, orders, allocations, admin leads/escalations, dan `/api/pools/telemetry` role-aware terpasang dengan session HMAC cookie (`fiscycle_session`).
- [x] **Production Stripping & Keamanan UI:** `<DemoPitchToolbar />`, `/showcase`, `/desktop/help`, `/desktop/browser`, `lib/demo/*`, `quickLoginAsRole`, OTP demo `177013`/`123456`, pre-fill token `'FSC-FARM-0028'`, semua tombol "Reset Demo", tanggal hardcoded `2026-11-xx`, kontak dummy `wa.me/6281234567890`, dan seluruh import `@/mocks/seed` di runtime telah dihapus.
- [x] **Perbaikan 4 Bug Kontrak AI (`app/api/ai/*` ↔ `lib/ai/client.ts`):** Kontrak `/water-quality/analyze`, BSF Growth B1 + `bsf_dss`, upload foto nyata `/api/ai/bsf-photo` + simpan sampel, serta `/api/ai/match-supply` diperbaiki dan seluruh inferensi dicatat ke `ai_inference_logs`.
- [x] **Sinkronisasi UI Mobile, Admin Web & Desktop Portal:** 6 Zustand stores (`store/*.ts`) terhidrasi dari Neon API, polling telemetri 30 detik via `RoleGuard`, `DO` & `Amonia` menampilkan `"Belum tersedia"` saat `null`, export CSV/PDF nyata, modal edit kolam & form persisten ke DB, `app/(mobile)/admin/mobile/page.tsx` diarahkan ke `/admin/dashboard`, serta 16 halaman Desktop Portal terhubung ke store & API.
- [x] **Branding Browser & Tab Title:** Ikon cropped emblem Fiscycle (`app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`, `public/icons/icon-192.png`, `public/icons/icon-512.png`) dan `<DocumentTitleSync />` dengan format `<Konteks Page> - Fiscycle` terpasang di `app/layout.tsx`.
- [x] **Isolasi Branch Deployment (`vercel.json` & Branch `prod`):** `vercel.json` memblokir auto-deploy pada semua branch dev (`master`, `rasya-branch`, dll.) dan hanya mengizinkan `prod`; branch `prod` telah dibuat dan di-push ke `origin/prod` sementara lokal tetap di `master`.
- [x] **Verifikasi Teknis Terakhir:** `tsc --noEmit` EXIT 0, `pnpm build` (Turbopack) EXIT 0 untuk 111 routes + `proxy.ts`, dan E2E smoke test ke-4 role di `next start` (`ALL_PASS`).
