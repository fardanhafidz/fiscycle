# Changelog

Seluruh perubahan penting pada aplikasi **Fiscycle PWA** dicatat pada dokumen ini.

## [1.0.0] - 2026-12-14

### Added
- **PWA Production Support:**
  - Service Worker (`/sw.js`) dengan strategi *network-first* untuk navigasi halaman + fallback `/offline.html` dan *stale-while-revalidate* untuk aset statis, sambil melewati seluruh endpoint `/api/*`.
  - Halaman instalasi khusus `/install` (`1-tap install` untuk Android/Chrome/Edge dan panduan visual Safari iOS).
  - Komponen `PwaRegistrar` (banner instalasi non-intrusif di browser mobile pada rute masuk) dan `PwaAutoResume` (melanjutkan sesi terautentikasi langsung ke dashboard role saat membuka ikon PWA).
  - Metadata Apple Web App (`appleWebApp`), `viewportFit: "cover"`, `shortcuts` manifest, ikon `any` & `maskable` (192px & 512px), serta header `Cache-Control` khusus `/sw.js` dan `/manifest.json` di `next.config.ts`.
- **Database & Multi-Role Seeder:**
  - Skema penuh 21 tabel di Neon PostgreSQL (`db/schema.sql`) dan seeder idempotent (`scripts/seed.mjs` dengan dukungan `--wipe`, plus `pnpm db:seed` / `pnpm db:seed:wipe`).
  - 4 akun seeder per role (`mitra`, `b2b`, `b2c`, `admin`) dan 9 kolam hardware IoT real (Supabase & Firebase RTDB).
- **Repository & Documentation:**
  - Template `.env.example`, `.gitignore` bersih, pemindahan audit produksi ke `.specs/PRODUCTION_TODO_AUDIT.md`, dan pembaruan menyeluruh `README.md`.

### Removed
- Menghapus folder `mocks/` yang sudah tidak direferensikan di runtime setelah migrasi penuh ke Neon PostgreSQL.
