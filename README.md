# Dashboard SIAP SAR — BASARNAS Kelas B Mamuju

**Sistem Informasi Aset Terpadu** untuk pemantauan kesiapsiagaan armada/peralatan SAR, logbook perjalanan, checklist perawatan berkala, berita acara kerusakan, tiket maintenance (EWS), laporan eksekutif, serta audit kepatuhan.

## Tech Stack Utama

- **Framework:** Next.js 16.4.0 (App Router, Turbopack, `src/proxy.ts`) + React 19.3 + TypeScript 5
- **UI & Styling:** Tailwind CSS v4, komponen UI bergaya shadcn/ui, Lucide Icons, Leaflet, Recharts
- **Backend & Database:** Supabase (PostgreSQL + RLS InitPlan + RPC `SECURITY DEFINER`, Auth NIP-based, Realtime, Private Storage `siap-sar-media`)
- **State & Caching:** TanStack Query v5 (`staleTime: Infinity` in-memory cache + Realtime sync)
- **PWA & Field Tools:** Web App Manifest + Service Worker (`/sw.js` & `/offline`), QR Code (`qrcode.react` & `html5-qrcode`), Export Excel (`exceljs`) & PDF (`jspdf`)

## Mulai Cepat

1. **Instal dependensi**
   ```bash
   pnpm install
   ```
2. **Konfigurasi `.env`**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   NEXT_PUBLIC_URL_QRCODE=http://localhost:3000
   ```
3. **Siapkan Supabase (SQL Editor)**  
   Jalankan berurutan dari folder `scripts/`:
   - `scripts/seed-supabase-data.sql` & `scripts/seed-operator-dashboard.sql`
   - `scripts/rls-policies.sql`
   - `scripts/optimize-indexes-and-rls.sql`
   - `scripts/enable-realtime.sql`
   - `scripts/setup-storage-bucket.sql`
4. **Jalankan server pengembangan**
   ```bash
   pnpm dev
   ```

## Perintah Penting

- `pnpm exec tsc --noEmit --incremental false --pretty false` — Typecheck TypeScript
- `pnpm lint` — ESLint
- `pnpm exec jest --ci --maxWorkers=2` — Suite unit & integrasi Jest
- `node --test scripts/__tests__/export-supabase-sql.test.mjs` — Uji skrip ekspor SQL
- `pnpm db:export` — Ekspor skema & data Supabase ke `databases-siap-sar.sql`

## Dokumentasi Lengkap

- **Dokumentasi Teknis End-to-End:** [`dokumentasi_tech_stack.md`](dokumentasi_tech_stack.md)
- **Panduan Pengguna:** [`sistem_dokumentasi.md`](sistem_dokumentasi.md)
- **Analisis Biaya Operasional:** [`cost_analisys.md`](cost_analisys.md)
