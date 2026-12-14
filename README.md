This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Database Seeder & Akun Demo

Seeder mengisi **4 akun (1 akun per role)** dan **9 kolam real** dari dashboard IoT ke database Neon PostgreSQL (membutuhkan `DATABASE_URL` di `.env.local`).

### Menjalankan Seeder

```bash
# Seed atau perbarui data (idempotent)
node scripts/seed.mjs

# Hapus data lama di tabel users & pools lalu seed ulang dari awal
node scripts/seed.mjs --wipe
```

Alternatif SQL manual lewat Neon SQL Editor: jalankan `db/schema.sql` lalu `db/seed.sql`.

### Daftar Akun Seeder

Password semua akun seeder: `fiscycle123`

| Role | Email | Password | Nama | UUID | Redirect Setelah Login |
|---|---|---|---|---|---|
| `mitra` | `mitra@fiscycle.com` | `fiscycle123` | Budi Santoso (Mitra) | `00000000-0000-4000-8000-000000000001` | `/mitra/dashboard` |
| `b2b` | `b2b@fiscycle.com` | `fiscycle123` | Hendro Wijaya (B2B) | `00000000-0000-4000-8000-000000000002` | `/b2b/dashboard` |
| `b2c` | `b2c@fiscycle.com` | `fiscycle123` | Sari Wulandari (B2C) | `00000000-0000-4000-8000-000000000003` | `/b2c/marketplace` |
| `admin` | `admin@fiscycle.com` | `fiscycle123` | Andi Pratama (Admin) | `00000000-0000-4000-8000-000000000004` | `/admin/dashboard` |

### Daftar Kolam Real Akun Mitra (9 Kolam)

| # | Nama Kolam | Grup Lokasi | Sumber | Tabel / Path Resource | `source_pool_id` |
|---|---|---|---|---|---|
| 1 | `Kolam B40 1` | `b40` | `supabase` | `automatic_pool` | `catfish_auto` |
| 2 | `Kolam B40 2` | `b40` | `supabase` | `control_pool` | `catfish_control` |
| 3 | `Trubus Jaya 1` | `trubus` | `firebase` | `smart_aquaculture/kolam_01` | — |
| 4 | `Trubus Jaya 2` | `trubus` | `firebase` | `smart_aquaculture/kolam_02` | — |
| 5 | `Trubus Jaya 3` | `trubus` | `firebase` | `smart_aquaculture/kolam_03` | — |
| 6 | `Ponorogo 1` | `ponorogo` | `firebase` | `smart_aquaculture/ponorogo_01` | — |
| 7 | `Ponorogo 2` | `ponorogo` | `firebase` | `smart_aquaculture/ponorogo_02` | — |
| 8 | `Kolam Ponorogo 3` | `ponorogo` | `supabase` | `ponorogo_3` | `ponorogo_3` |
| 9 | `Kolam Ponorogo 4` | `ponorogo` | `supabase` | `ponorogo_4` | `ponorogo_4` |
