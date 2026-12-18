# Runbook Deployment — Fiscycle Web + AI Engine (`new ai`) + Explainable AI (LLM)

Dokumen ini berisi daftar perubahan yang sudah disiapkan di codebase serta langkah eksekusi dari PowerShell Anda untuk menyelesaikan deployment AI (`fiscycle-model-ai`) dan Web App (`fiscycle`).

---

## Ringkasan Implementasi yang Sudah Siap

1. **Model B Forecast (`+30m/+60m/+120m`) + Upgrade Gateway AI**
   - [`lib/ai/waterV3.ts`](file:///c:/Kuliah/Programming/1. Hackathon/fiscycle-repo/fiscycle/lib/ai/waterV3.ts): mem-parsing dan mengekspose keluaran **Model B (`forecast.byParameter[param][30|60|120]`)** baik dari upstream FastAPI (`new ai` / `water-ai-v3`) maupun dari `computeLocalWaterV3`.
   - [`app/api/ai/recommend/[pondId]/route.ts`](file:///c:/Kuliah/Programming/1. Hackathon/fiscycle-repo/fiscycle/app/api/ai/recommend/%5BpondId%5D/route.ts): menaikkan timeout upstream dari `2500 ms` → `8000 ms` untuk mendukung container cloud dan menyertakan `forecast` pada response JSON.

2. **Explainable AI (LLM) Anti-Halusinasi (Zero Dependency)**
   - [`lib/ai/explainWater.ts`](file:///c:/Kuliah/Programming/1. Hackathon/fiscycle-repo/fiscycle/lib/ai/explainWater.ts): engine Explainable AI berbasis `fetch()` native dengan prioritas provider otomatis:
     1. **Google Gemini** (`GEMINI_API_KEY`, default `gemini-2.5-flash`)
     2. **Azure OpenAI** (`AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_DEPLOYMENT`)
     3. **OpenAI / Groq / OpenRouter / Vercel AI Gateway** (`OPENAI_API_KEY`, opsional `OPENAI_BASE_URL`, `OPENAI_MODEL`)
     4. **Fallback Terstruktur (`DETERMINISTIC_XAI`)** dalam Bahasa Indonesia jika API key LLM belum diisi / offline.
   - [`app/api/ai/explain/[pondId]/route.ts`](file:///c:/Kuliah/Programming/1. Hackathon/fiscycle-repo/fiscycle/app/api/ai/explain/%5BpondId%5D/route.ts): endpoint `GET` & `POST` untuk menghasilkan interpretasi data sensor nyata (`pH`, `Suhu`, `NTU`, `TDS`) dan bedah **Model A, Model B, Model C**, serta mencatat audit log ke tabel `ai_inference_logs` (`domain = 'water_xai_llm'`).

3. **UI Explainable AI pada Detail Kolam Mitra**
   - [`app/(mobile)/mitra/ponds/[id]/page.tsx`](file:///c:/Kuliah/Programming/1. Hackathon/fiscycle-repo/fiscycle/app/%28mobile%29/mitra/ponds/%5Bid%5D/page.tsx): tab **Diagnostik AI** kini menampilkan kartu **Interpretasi Explainable AI** (indikator `LLM • <Provider>` atau `XAI Terstruktur`, penjelasan per sensor, bedah 3 model AI, langkah prioritas, dan prediksi `+30m/+60m/+120m` di breakdown parameter).

4. **Skrip Deployment Azure Container Apps**
   - [`deploy/azure-deploy.ps1`](file:///c:/Kuliah/Programming/1. Hackathon/fiscycle-repo/fiscycle-model-ai/deploy/azure-deploy.ps1): skrip PowerShell idempoten untuk `git pull origin main`, auto-deteksi folder `new ai` (atau `water-ai-v3`), build image di Azure (`az acr build`), deploy Azure Container Apps port `8003`, dan verifikasi `/health`.

---

## Langkah Eksekusi Deployment (PowerShell)

### 1. Ambil folder `new ai` & Deploy AI Container ke Azure Container Apps

```powershell
cd "c:\Kuliah\Programming\1. Hackathon\fiscycle-repo\fiscycle-model-ai"

# Pull folder 'new ai' dari repo private GitHub dan lihat isinya
git pull origin main
Get-ChildItem

# Deploy otomatis (akan memprioritaskan folder 'new ai' jika ada)
# Catatan: Ubah -AcrName jika nama 'fiscycleaiacr' sudah dipakai di Azure global
.\deploy\azure-deploy.ps1 -ResourceGroup "fiscycle-rg" -Location "southeastasia" -AcrName "fiscycleaiacr01"
```

> **Alternatif cepat jika belum memakai Azure CLI (Railway / Render):**
> - Buat service baru dari repo `rasyagonn/fiscycle-model-ai` dengan **Root Directory**: `new ai` (atau `water-ai-v3`).
> - Pastikan port container `8003` serta env `FISCYCLE_V3_INGEST_TOKEN`, `FISCYCLE_V3_RESEARCH_TOKEN`, dan `FISCYCLE_V3_ALLOWED_POOLS=catfish_control,catfish_auto,automatic_pool` terisi.

---

### 2. Hubungkan Env AI & LLM ke Web App (`fiscycle`)

Tambahkan variabel berikut ke `c:\Kuliah\Programming\1. Hackathon\fiscycle-repo\fiscycle\.env.local` (untuk tes lokal) **dan** di Vercel Project Settings → Environment Variables (`Production` & `Preview`):

```dotenv
FISCYCLE_WATER_V3_URL="https://<fqdn-dari-output-deploy-ai>"
FISCYCLE_WATER_V3_TOKEN="<FISCYCLE_WATER_V3_TOKEN-dari-output-deploy-ai>"
FISCYCLE_WATER_V3_POOL_ID="catfish_control"

# Pilih salah satu LLM untuk Explainable AI:
GEMINI_API_KEY="<your-gemini-api-key>"
GEMINI_MODEL="gemini-2.5-flash"
```

Atau lewat Vercel CLI dari folder `fiscycle`:

```powershell
cd "c:\Kuliah\Programming\1. Hackathon\fiscycle-repo\fiscycle"
$env:PATH = "C:\Program Files\nodejs;$env:PATH"

npx vercel env add FISCYCLE_WATER_V3_URL production
npx vercel env add FISCYCLE_WATER_V3_TOKEN production
npx vercel env add FISCYCLE_WATER_V3_POOL_ID production
npx vercel env add GEMINI_API_KEY production
```

---

### 3. Verifikasi Typecheck, Lint, Build & Deploy ke Vercel (`prod`)

Sesuai `vercel.json`, hanya branch **`prod`** yang men-trigger deployment otomatis Vercel:

```powershell
cd "c:\Kuliah\Programming\1. Hackathon\fiscycle-repo\fiscycle"
$env:PATH = "C:\Program Files\nodejs;$env:PATH"

pnpm typecheck
pnpm lint
pnpm build

# Tes lokal sebelum push
pnpm dev
```

Setelah localhost terverifikasi (`http://localhost:3000/mitra/ponds/13edc214-663a-406d-8183-a19e9a14a999` → tab **Diagnostik AI**):

```powershell
git add -A
git commit -m "feat(ai): add Model B forecast, LLM Explainable AI, and Azure deploy runbook"
git push origin HEAD:prod
```

---

## Checklist Verifikasi Pasca-Deploy

1. `GET https://<ai-domain>/health` mengembalikan `200` dengan `ready: true`.
2. `GET https://<web-domain>/api/ai/recommend/<pondId>` mengembalikan `"mode": "LIVE_FASTAPI"`, `"aiEngine": "LIVE_WATER_V3"`, serta objek `anomaly`, `forecast`, dan `risk`.
3. `GET https://<web-domain>/api/ai/explain/<pondId>` mengembalikan `"mode": "LIVE_LLM"` dengan `provider: "Gemini"` (atau `OpenAI`/`Azure OpenAI`), dan **tidak pernah** mengarang angka `DO` atau `NH3`.
4. Tab **Diagnostik AI** di halaman detail kolam menampilkan kartu **Interpretasi Explainable AI** dengan badge `LLM • Gemini` dan proyeksi `+30m/+60m/+120m`.
