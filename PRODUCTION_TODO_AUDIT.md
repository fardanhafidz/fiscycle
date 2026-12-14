# Fiscycle — Audit Menyeluruh & Master TODO Menuju Production Release

> **Tanggal Audit Awal:** 14 Desember 2026  
> **Status Terkini:** **Production Overhaul Selesai & Terverifikasi** (`tsc --noEmit` EXIT 0, `pnpm build` EXIT 0 across 111 routes, E2E smoke test 4 role `ALL_PASS`)  
> **Catatan Pending Ops (Non-Blokir):** Konfigurasi Env Vars Vercel (`SESSION_SECRET` & `DATABASE_URL`) dan Deploy Microservice AI (`fiscycle-model-ai`) ke Azure (sesuai arahan user agar ditunda ke belakang)

---

## Ringkasan Eksekutif

Secara visual, slicing UI dari Figma sudah sangat lengkap (**45 screen** di halaman Figma `Main` `437:976`, **47 screen** termasuk Desktop Portal di `Page 1` `0:1`, serta total **92 file `page.tsx`** termasuk alias/redirect). Namun dari sisi fungsionalitas backend, data, dan keamanan:

1. **~90% fitur bisnis masih berjalan di `localStorage` (Zustand) + data mock statis (`mocks/seed*.ts`) atau array hardcoded lokal**, bukan database Neon atau backend API nyata.
2. **Baru 2 tabel yang tersedia di Neon DB aktif (`fiscycle` / `round-rice-77880984`)**, yaitu `users` (4 akun seeder) dan `pools` (9 kolam IoT real untuk akun Mitra).
3. **Baru 2 alur API yang benar-benar terhubung ke server/hardware nyata**: `/api/auth/login` (parsial — belum mengembalikan `role`) dan `/api/pools/telemetry` (membaca registry `pools` dari Neon dan mengambil telemetri real dari Supabase & Firebase RTDB).
4. **Terdapat 4 bug kontrak API AI nyata** antara Next.js BFF (`app/api/ai/*`), frontend (`mitra/bsf`, `mitra/bsf/camera`, `mitra/ponds/[id]`), dan FastAPI (`fiscycle-model-ai`) yang membuat respon AI di UI diam-diam gagal / mentok pada angka hardcoded.
5. **Banyak fitur bypass auth, quick-login demo, tombol "Reset Demo", kode OTP demo (`177013` / `123456`), tanggal demo hardcoded (`2026-11-xx`), dan `DemoPitchToolbar` (`⚡ Pitch Mode`)** yang wajib disingkirkan sebelum rilis produksi.

---

## Bagian 1: Pemetaan Kerja Working Agent Saat Ini (IoT + Seeder + Auth) — JANGAN DIGANGGU

Berdasarkan status Git (`HEAD d60c8d2`), timestamp file terbaru (`2026-12-14 02:45 WIB`), dan inspeksi langsung Neon DB (`round-rice-77880984`), ada working agent lain yang sedang mengintegrasikan **IoT sensor real + Seeder Neon + Auth server**. **Jangan sentuh area ini sampai working agent selesai & commit checkpoint:**

### File yang Sedang Dikerjakan Working Agent
- **Database & Seeder:** `db/schema.sql`, `db/seed.sql`, `scripts/seed.mjs`, `scripts/set-password.mjs`
- **Auth & Session Server:** `app/api/auth/login/route.ts`, `app/api/auth/logout/route.ts`, `lib/server/password.ts`, `lib/server/session.ts`
- **IoT Pool Registry & Adapters:** `app/api/pools/telemetry/route.ts`, `lib/server/pools/registry.ts`, `lib/server/pools/adapters.ts`, `lib/server/pools/service.ts`, `lib/types/pools.ts`, `lib/sensorPonds.ts`
- **Integrasi Store & UI Mitra:** `store/useAuthStore.ts`, `store/useMitraStore.ts`, `app/(mobile)/mitra/layout.tsx`, `components/mitra/SensorPondDetail.tsx`, `app/(mobile)/mitra/ponds/[id]/page.tsx`

### Status Neon Database Aktif (`round-rice-77880984` / `fiscycle`)
- **Tabel `users` (4 baris):**
  - `00000000-0000-4000-8000-000000000001` — `mitra@fiscycle.com` (`role: 'mitra'`, password `fiscycle123`)
  - `00000000-0000-4000-8000-000000000002` — `b2b@fiscycle.com` (`role: 'b2b'`, password `fiscycle123`)
  - `00000000-0000-4000-8000-000000000003` — `b2c@fiscycle.com` (`role: 'b2c'`, password `fiscycle123`)
  - `00000000-0000-4000-8000-000000000004` — `admin@fiscycle.com` (`role: 'admin'`, password `fiscycle123`)
- **Tabel `pools` (9 baris kolam IoT real milik Mitra `...0001`):**
  - Grup `b40` (Supabase): `Kolam B40 1` (`automatic_pool` / `catfish_auto`), `Kolam B40 2` (`control_pool` / `catfish_control`)
  - Grup `trubus` (Firebase RTDB `monitoring-aquaculture`): `Trubus Jaya 1..3` (`smart_aquaculture/kolam_01..03`)
  - Grup `ponorogo` (Firebase RTDB `ponorogo-aquaculture` + Supabase): `Ponorogo 1..2` (`smart_aquaculture/ponorogo_01..02`), `Kolam Ponorogo 3..4` (`ponorogo_3`, `ponorogo_4`)

### Celah / Mid-Flight Seam untuk Dikoordinasikan Setelah Working Agent Selesai
- [x] `[P0]` **`app/api/auth/login/route.ts`:** Query SQL mengembalikan profil lengkap termasuk `role`, `phone`, `organization_name`, `address`, `partner_token_verified`, `onboarding_completed`, dan mendukung login via email maupun nomor HP.
- [x] `[P0]` **`store/useAuthStore.ts`:** Tidak lagi hardcode `role: 'mitra'`; disinkronkan lewat `/api/auth/login`, `/api/auth/me`, dan `hydrateWorkspace`.
- [x] `[P0]` **`scripts/set-password.mjs`:** Mendukung pilihan `role` secara interaktif.
- [x] `[P1]` **`db/seed.sql` & `scripts/seed.mjs`:** Disatukan ke 21 tabel di Neon `round-rice-77880984` (`node scripts/seed.mjs` idempotent).
- [x] `[P1]` **`lib/sensorPonds.ts` & `app/(mobile)/mitra/ponds/[id]/page.tsx`:** Seluruh kolam sensor real menampilkan UI lengkap (chart historis `telemetryHistory`, forecast AI 30/60/120m, Edit Konfigurasi Kolam ke DB, serta `"Belum tersedia"` untuk DO & Amonia yang bernilai `null`).

---

## Bagian 2: Daftar Fitur Debug, Demo Cepat, Auth Bypass & Pitch Tooling (SELESAI DIHAPUS)

### 2.1 Global Pitch Toolbar, Showcase & Helper Demo
- [x] `[P0]` **`app/layout.tsx` & `components/shared/DemoPitchToolbar.tsx`:** `<DemoPitchToolbar />` dihapus dari root layout dan file komponen dihapus.
- [x] `[P0]` **`app/showcase/page.tsx`:** Dihapus.
- [x] `[P0]` **`app/desktop/help/page.tsx`:** Dihapus.
- [x] `[P0]` **`app/desktop/browser/page.tsx`:** Dihapus.
- [x] `[P1]` **Helper & script demo:** `lib/demo/resetAllStores.ts`, `lib/demo/verifyGoldenThread.ts`, dan `scratch/audit_links.py` dihapus.

### 2.2 Auth Auto-Login Bypass & Keamanan Route (CRITICAL SECURITY)
- [x] `[P0]` **`app/(mobile)/mitra/layout.tsx`, `b2b/layout.tsx`, `b2c/layout.tsx`, `app/(admin)/admin/layout.tsx`:** Seluruh auto-login `quickLoginAsRole` dihapus dan dilindungi `RoleGuard`.
- [x] `[P0]` **`components/shared/RoleGuard.tsx`:** Dihardening dengan revalidasi `/api/auth/me` + `hydrateWorkspace()` serta polling `/api/pools/telemetry` setiap 30 detik.
- [x] `[P0]` **Server-side Route Protection (`proxy.ts`):** Dibuat di root `fiscycle/proxy.ts` memakai HMAC Web Crypto untuk memverifikasi cookie `fiscycle_session` pada `/mitra/*`, `/b2b/*`, `/b2c/*`, `/admin/*`, `/desktop/*`.
- [x] `[P0]` **`store/useAuthStore.ts` & `store/useMitraStore.ts`:** `quickLoginAsRole`, `loginWithEmail`, `SEED_USERS`, dan `restoreDemoPonds()` dihapus.

### 2.3 Login, Token Mitra & OTP Bypass
- [x] `[P0]` **`app/(mobile)/auth/login/page.tsx`:** Panel Demo Quick Access & OAuth palsu dihapus; Lupa Password disambungkan ke `POST /api/auth/forgot-password`.
- [x] `[P0]` **`app/(mobile)/auth/mitra/verify/page.tsx` & `lib/constants.ts`:** Hardcoded OTP `177013` / `123456` (`DEMO_OTP_CODE`) dihapus dan diverifikasi via `/api/auth/mitra/otp`.
- [x] `[P0]` **`app/(mobile)/auth/mitra/token/page.tsx`:** Pre-fill `'FSC-FARM-0028'` dihapus; validasi ke `/api/auth/mitra/token`.

### 2.4 Tombol "Reset Demo" Tersebar di UI
- [x] `[P0]` `components/admin/AdminSidebar.tsx`, `b2b/profile/page.tsx`, `b2c/profile/page.tsx`, `b2c/wallet/page.tsx`, `mitra/profile/page.tsx` — seluruh tombol Reset Demo & import `@/lib/demo/resetAllStores` dihapus.

### 2.5 Hardcoded Demo Dates, Dummy Contacts & Mock Seed Imports
- [x] `[P1]` `DEMO_TODAY` dan seluruh tanggal hardcoded `2026-11-xx` di runtime app/stores dihapus dan diganti tanggal dinamis.
- [x] `[P1]` Kontak WA dummy `wa.me/6281234567890`, email sintetis `@example.com`, dan nomor HP dummy `'081234567899'` dihapus.
- [x] `[P1]` Seluruh import `@/mocks/seed` di runtime (`app/`, `components/`, `store/`, `lib/`) dan file `app/api/iot/telemetry/route.ts` dihapus.
- [x] `[P2]` `package-lock.json` dihapus (`pnpm-lock.yaml` tetap digunakan).

---

## Bagian 3: Ketidaksinkronan (Mismatch) Frontend ↔ Backend ↔ AI Service ↔ Database

### 3.1 Ringkasan Mismatch Utama

| Lapisan | Kondisi Saat Ini | Seharusnya / Target Sinkronisasi | Dampak Jika Tidak Diperbaiki |
| :--- | :--- | :--- | :--- |
| **Neon DB Tables** | Project aktif `fiscycle` (`round-rice-77880984`) hanya punya `users` & `pools`. Project terpisah `fiscycle-hackathon` (`gentle-bread-83459389`) punya `iot_telemetry_logs`, `ai_inference_logs`, `golden_thread_events`. | Satu skema terpadu di Neon `fiscycle` mencakup seluruh entitas: `farms`, `ponds`/`pond_cycles`, `iot_telemetry_logs`, `iot_devices`, `ai_insights`, `ai_inference_logs`, `farm_tasks`, `feed_logs`, `bsf_batches`, `bsf_feed_allocations`, `bsf_photo_samples`, `waste_contributions`, `wallets`, `point_transactions`, `retail_products`, `orders`, `order_items`, `supply_allocation_offers`, `leads`, `escalation_tickets`. | Semua transaksi order, waste, poin, BSF, dan CRM hilang jika browser ganti perangkat / clear cache; tidak ada sumber kebenaran server. |
| **User ID & Seed Email** | Neon `db/seed.sql` memakai UUID `00000000-0000-4000-8000-000000000001..04` (`*@fiscycle.com`). Frontend `mocks/seedUsersAndWallets.ts` memakai string ID `USR-MITRA-01`, `USR-B2B-01`, `USR-B2C-01`, `USR-ADMIN-01`. | Seluruh relasi user (`wallets`, `orders`, `contributions`, `farms`, `pools`) harus memakai UUID dari Neon `users.id`. | Login via Neon membuat `getWalletByUserId(currentUser.id)` return `undefined`, filter order B2B/B2C kosong, dan `SEED_ADDRESSES` gagal cocok. |
| **Login Identifier** | UI `auth/login/page.tsx` label *"Email atau Nomor HP"*. Backend `api/auth/login/route.ts` hanya `WHERE lower(email) = ${email}`, dan `users` belum punya kolom `phone`. | Tambah kolom `phone` + `organization_name` + `address` di `users`, serta dukung lookup email atau nomor HP di `/api/auth/login`. | User yang mencoba login dengan nomor HP selalu gagal. |
| **Sensor IoT Parameters** | Hardware real (Supabase/Firebase) hanya mengirim 4 metrik: `ph`, `temperature`, `tds`, `turbidity`. **Tidak ada `dissolvedOxygenMgL` (DO) maupun `ammoniaMgL` (NH3).** | Sesuaikan model evaluasi & UI: evaluasi `tdsPpm` di `lib/telemetry.ts` + tampilkan status sensor opsional/null dengan jelas untuk DO & NH3 (jangan asumsikan selalu ada). | `derivePondStatus` mengabaikan `tdsPpm` (selalu tidak dinilai), sementara UI KPI & alert DO/NH3 kosong atau fallback ke mock. |
| **Threshold Sensor** | `db/schema.sql` (`pools`): `temp_max = 32.0`, `turbidity_max = 8.0`. `lib/telemetry.ts`: `temperatureC` Aman `26–30` / Perhatian `30–32`, `turbidityNtu` Aman `<= 30` / Perhatian `30–50`. `lib/sensorPonds.ts:15` hanya mapping `'Baik'` / `'Perhatian'` (`'Kritis'` & `'Offline'` hilang). | Samakan ambang batas antara DB `pools` dan `lib/telemetry.ts`, serta dukung status `'Baik'`, `'Perhatian'`, `'Kritis'`, `'Offline'` secara konsisten. | Status kesehatan kolam di backend `/api/pools/telemetry` dan UI `lib/telemetry.ts` saling bertentangan. |
| **Duplikasi Endpoint IoT** | Ada `/api/pools/telemetry` (real Neon + Supabase/Firebase) dan `/api/iot/telemetry` (mock `SEED_PONDS`, POST tidak persist). `lib/ai/client.ts` memanggil `/api/iot/telemetry`. | Konsolidasikan ke `/api/pools/telemetry` (atau hapus `/api/iot/telemetry` mock) dan update `lib/ai/client.ts`. | Developer/UI bisa salah memanggil endpoint mock. |
| **Env Vars Lokal vs Vercel** | `.env.local`: punya `DATABASE_URL`, `FISCYCLE_DEMO_USER_ID`, `SESSION_SECRET` (kurang `FISCYCLE_AI_URL`, `FISCYCLE_AI_TOKEN`). Vercel (`prj_TiCAe50UIDAUcSMNnlKb7sB1rUE3`): punya `FISCYCLE_AI_URL`, `FISCYCLE_AI_TOKEN`, `DATABASE_URL` (**kurang `SESSION_SECRET`**). | Tambahkan `SESSION_SECRET` (>= 32 char) di Vercel Production, samakan `DATABASE_URL` Vercel ke Neon `round-rice-77880984`, dan lengkapi `FISCYCLE_AI_URL` & `FISCYCLE_AI_TOKEN` di `.env.local`. | Di Vercel production, `POST /api/auth/login` akan **crash HTTP 500** di `lib/server/session.ts:9` karena `SESSION_SECRET` belum diset! |

### 3.2 Detail 4 Bug Kontrak AI (`fiscycle` BFF ↔ `fiscycle-model-ai` FastAPI ↔ Frontend)
1. **Bug 1 — `app/api/ai/recommend/[pondId]/route.ts:86-96` selalu ditolak FastAPI (HTTP 422) & 404 untuk kolam Neon:**
   - Mengirim `{ pond_id, timestamp, mode, ph, temperature_c, turbidity_ntu }` ke `POST /water-quality/analyze`, padahal `AnalyzeRequest` (`fiscycle-model-ai/ai-service/app/schemas/water_quality.py:57-63` dengan `extra="forbid"`) mewajibkan `{ pond_id, mode: "historical_replay", current_timestamp, readings: [{ timestamp, ph, temperature_c, turbidity_ntu, pond_id }] }`.
   - Selain itu, route ini hanya mencari `pondId` di `SEED_PONDS` (`POND-01`..`POND-06`), sehingga untuk UUID kolam Neon nyata akan mengembalikan **404 Not Found**, dan di UI `app/(mobile)/mitra/ponds/[id]/page.tsx:53` dipagari `if (!pond || pond.sensor) return;` sehingga kolam nyata tidak pernah memanggil AI.
2. **Bug 2 — `app/(mobile)/mitra/bsf/page.tsx:61` membaca field salah pada BSF Growth Model B1:**
   - UI membaca `data.data.predicted_next_weight_mg`, sedangkan `app/api/ai/bridge/route.ts:117-175` mengembalikan `data.result.predicted_weight_mg`. Exception tertangkap blok `catch` dan UI selalu menampilkan angka awal `195.4 mg`.
   - Halaman `/mitra/bsf` juga belum memanggil `domain: 'bsf_dss'` yang sebenarnya sudah tersedia di `/api/ai/bridge`.
3. **Bug 3 — `app/(mobile)/mitra/bsf/camera/page.tsx:25-37` membaca field salah + hanya upload gambar statis:**
   - Selalu melakukan `fetch('/images/bsf-batch-1.jpg')` (belum ada input kamera/file upload nyata).
   - Membaca `json.data.larva_count` dan `json.data.mean_weight_mg`, padahal `app/api/ai/bsf-photo/route.ts:125-134` mengembalikan `json.summary.detected`, `json.summary.analyzed`, `json.summary.mean_estimated_weight_mg`, `json.summary.analyzed_visible_mass_g`. Akibatnya UI selalu menampilkan nilai hardcoded (`130 larva`, `0,21 g/larva`, `14,8 kg`, `Batch #BSF-04`, `Kolam 4`).
4. **Bug 4 — Endpoint & Payload AI Tidak Konsisten Lainnya:**
   - `app/api/ai/match-supply/route.ts:67` menembak `${AI_URL}/api/v1/match-supply` yang tidak ada di `fiscycle-model-ai`, serta masih lookup ke `SEED_ORDERS` / `SEED_PONDS` (bukan Neon DB).
   - `app/api/ai/bridge/route.ts:283-305` (`water_analyze`) mengirim tanggal hardcoded `'2026-11-04T06:30:00..08:30:00'` dan mensintesis 3 data palsu alih-alih memakai histori pembacaan sensor nyata.
   - `lib/ai/client.ts` (`FiscycleAiClient`) tidak dipakai oleh halaman mana pun dan tipe `BsfForecastResponse` tidak sesuai output `/api/ai/bridge`.

---

## Bagian 4: Audit Figma vs Implementasi Route & Kebersihan Route

### Cakupan Desain Figma (`vf4fdtTzNjzygSqgWpDQAP`)
- **`Main` (`437:976`):** 45 screen final (`1.01–1.18` Auth & Onboarding, Mitra Mobile Dashboard/Kolam/BSF/Perangkat/Pasar/Insight/Laporan, 5 Admin Web Console screens, `3.01–3.07` B2C, `4.01–4.04` B2B).
- **`Page 1` (`0:1`):** 47 screen termasuk 13 screen Desktop Mitra Portal (`35:5387`..`65:17197`) dan 1 screen Admin Mobile (`69:70442`).
- **`Fiscycle Mobile UI — Full Spec` (`284:128`) & `Fiscycle B2B — Petambak App` (`259:128`):** iterasi desain awal (komponen/referensi).

### Temuan Kebersihan Route Next.js (`app/**/page.tsx`)
- **Broken internal links (`<Link>` / `router.push`):** Tidak ditemukan link mati secara statis ke path yang tidak ada.
- **21 Route Alias / Redirect 1–5 baris (duplikasi URL untuk screen yang sama):**
  - `auth/mitra/gateway` -> `auth/mitra` | `auth/mitra/otp` -> `auth/mitra/verify` | `auth/mitra/register` -> `auth/mitra/apply` | `auth/mitra/status` -> `auth/mitra/apply/status` | `auth/mitra/submitted` -> `auth/mitra/apply/success` | `auth/role-select` -> `auth/register/role`
  - `mitra/onboarding/activation` -> `activate` | `farm-profile` -> `business` | `pond-setup` -> `ponds` | `ready` -> `activate?ready=true` | `schedule` -> `installation` | `scheduled-confirm` -> `installation?scheduled=true` | `welcome` -> `onboarding`
  - `b2b` -> `b2b/dashboard` | `b2b/wallet` -> `b2b/profile` | `b2c/points` -> `b2c/wallet` | `admin` -> `admin/dashboard`
  - `desktop/help` -> `/showcase` | `desktop/ponds` -> `/desktop/ponds/POND-01` | `desktop/reports/production` -> `desktop/production` | `desktop/settings` -> `/desktop/devices`
  - **TODO:** Pilih satu URL kanonikal untuk setiap screen dan hapus alias yang tidak dipakai (atau jadikan `redirect` resmi hanya bila dibutuhkan untuk kompatibilitas bookmark).
- **16 Halaman Desktop Portal (`app/desktop/**`):** Seluruh halaman (`dashboard`, `farms`, `ponds/[pondId]`, `cycles`, `feed`, `bsf`, `harvest`, `devices`, `reports`, `production`, `insights`, `browser`) saat ini **100% statis/hardcoded** (`API=NONE`, `Stores=NONE`, tanpa `RoleGuard`). Perlu keputusan apakah masuk scope release v1 (wajib di-wire penuh ke Neon/API) atau ditunda/disembunyikan dulu.
- **Admin Mobile (`app/(mobile)/admin/mobile/page.tsx` — 1.863 baris):** Memakai `INITIAL_MOCK_LEADS` lokal, `alert('Exporting data CSV/Excel...')`, dan `wa.me/6281234567890`. Perlu keputusan apakah dihapus (cukup Admin Web `/admin/*`) atau di-refactor memakai API real.

---

## Bagian 5: Status Penyelesaian Master TODO per Modul

### 5.1–5.9 Implementasi Full-Stack & UI (SELESAI)
- [x] `[P0]` **Neon DB Schema (`db/schema.sql`) & Seeder (`scripts/seed.mjs`):** 21 tabel aktif di Neon `round-rice-77880984` (users, farms, pools, farm_tasks, feed_logs, iot_devices, ai_insights, ai_inference_logs, bsf_batches, bsf_feed_allocations, bsf_photo_samples, waste_contributions, wallets, point_transactions, retail_products, orders, supply_allocation_offers, leads, mitra_otp_codes, mitra_onboarding_state, escalation_tickets) terisi penuh.
- [x] `[P0]` **Backend API Routes & Auth (`app/api/**`, `lib/server/**`, `proxy.ts`):** Auth login/register/me/forgot-password, mitra apply/status/token/otp/onboarding, workspace bootstrap, ponds, tasks, devices/calibrate, bsf, waste/verify/reject, orders, allocations, admin leads/escalations, dan `/api/pools/telemetry` role-aware terpasang & terverifikasi.
- [x] `[P0]` **Kontrak AI & Logging (`app/api/ai/*`, `lib/ai/client.ts`):** 4 bug kontrak AI diperbaiki, seluruh inferensi dicatat ke `ai_inference_logs`, fallback deterministik berjalan aktif sambil menunggu deploy Azure.
- [x] `[P1]` **Zustand Stores & Auth Guards (`store/**`, `RoleGuard.tsx`, 5 layout):** Terhidrasi dari Neon API, bebas `mocks/seed`, polling telemetri 30 detik.
- [x] `[P1]` **Seluruh UI Mobile, Admin Web & Desktop Portal (`app/(mobile)/**`, `app/(admin)/**`, `app/desktop/**`):** Bebas mock/demo/reset/OTP bypass, `DO` & `Amonia` menampilkan **`"Belum tersedia"`** saat `null`, export CSV/PDF nyata, modal edit & form persisten ke DB. `app/(mobile)/admin/mobile/page.tsx` dialihkan ke `/admin/dashboard`.

### 5.10 Deployment, Konfigurasi & QA Akhir
- [ ] `[P0]` **[PENDING OPS - User Vercel]** Tambahkan `SESSION_SECRET` (random 32+ bytes) ke **Vercel Environment Variables** (`prj_TiCAe50UIDAUcSMNnlKb7sB1rUE3`) dan pastikan `DATABASE_URL` Vercel mengarah ke Neon `round-rice-77880984` (`fiscycle`).
- [ ] `[P1]` **[DITUNDA SESUAI ARAHAN USER]** Deploy microservice AI (`fiscycle-model-ai`) ke Azure dan tambahkan `FISCYCLE_AI_URL` + `FISCYCLE_AI_TOKEN` ke `.env.local` & Vercel (sementara menggunakan `DETERMINISTIC_FALLBACK`).
- [x] `[P1]` `npx tsc --noEmit` lulus dengan `EXIT: 0`.
- [x] `[P1]` `pnpm build` (Turbopack) lulus dengan `EXIT: 0` untuk seluruh 111 route + `proxy.ts`.
- [x] `[P1]` E2E smoke test terhadap `next start` lulus (`ALL_PASS`): redirect unauthenticated, login ke-4 role (`mitra`, `b2b`, `b2c`, `admin`), `/api/auth/me`, `/api/workspace/bootstrap`, `/api/pools/telemetry`, `/api/ai/recommend/[pondId]`, `/api/ai/bridge` (`bsf_b1` & `bsf_dss`), dan `/api/ai/match-supply`.

---

## Bagian 6: Urutan Eksekusi yang Disarankan (Fase 0 → Fase 5)

1. **Fase 0 — Sinkronisasi Working Agent:** Tunggu working agent menyelesaikan integrasi IoT + seeder + login, lalu commit/checkpoint terlebih dahulu.
2. **Fase 1 — Fondasi DB & Keamanan:** Konsolidasikan skema penuh Neon DB + Unified Seeder + perbaiki `/api/auth/login` (`role`), tambah `/api/auth/register` & `/api/auth/me`, pasang `proxy.ts`.
3. **Fase 2 — Perbaikan Kontrak AI & CRUD API:** Bereskan 4 bug kontrak AI (`recommend/[pondId]`, `bsf/page`, `bsf/camera`, `match-supply`) dan bangun semua CRUD API routes di `app/api/**`.
4. **Fase 3 — Migrasi Frontend & Perbaikan Stub Buttons:** Ganti Zustand mock / array hardcoded menjadi fetch API nyata per modul (`Mitra` -> `Admin` -> `B2B` -> `B2C`), dan lengkapi tombol stub (export CSV/PDF, catat pakan, tambah siklus, upload foto, copy link).
5. **Fase 4 — Production Stripping:** Hapus `DemoPitchToolbar`, `/showcase`, auth auto-login bypass, OTP `177013`/`123456`, tombol Reset Demo, tanggal hardcoded `2026-11-xx`, kontak dummy, alias route duplikat, dan import `mocks/seed*.ts`.
6. **Fase 5 — Deployment & E2E QA:** Sinkronkan env vars Vercel/Azure/Neon, jalankan `typecheck` + `lint` + `build`, dan uji alur penuh 4 role di environment produksi.
