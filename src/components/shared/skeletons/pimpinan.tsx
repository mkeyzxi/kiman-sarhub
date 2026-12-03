"use client";

import {
  Skeleton,
  SkeletonCard,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /pimpinan (Dashboard Pimpinan) — mereplikasi struktur JSX halaman
 * asli:
 *
 * 1. Page header (judul + subtitle)
 * 2. Grid 3 kartu readiness (ikon 12×12)
 * 3. Card "Rincian Kesiapan Aset" — header (judul + chip filter + sort) +
 *    tabel 5 kolom (nama & nama referensi disembunyikan di card mobile)
 * 4. Card "Kesiapan per Kategori Aset" — 4 baris progress (label 32 + bar)
 * 5. Card "Kepatuhan Personel" — tombol link + tabel 6 kolom
 * 6. Card "Riwayat Perjalanan" — tombol link + 5 baris event log
 * 7. Card "Notifikasi Terbaru" — 5 baris notifikasi
 */

/** Blok label baris progress (w-32) + bar. */
function KesiapanKategoriRow() {
  return (
    <div className="flex items-center gap-4">
      <div className="w-32">
        <Skeleton className="h-4 w-24" />
      </div>
      <div className="flex-1 space-y-1">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-8" />
        </div>
        <Skeleton className="h-2.5 w-full rounded-full" />
      </div>
    </div>
  );
}

/** Baris event log perjalanan (bg-slate-50, tanggal + info + badge). */
function RiwayatPerjalananRow() {
  return (
    <div className="flex items-start gap-4 rounded-lg bg-slate-50 p-4">
      <div className="shrink-0 text-center space-y-0.5">
        <Skeleton className="h-5 w-6 mx-auto" />
        <Skeleton className="h-3 w-14 mx-auto" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <Skeleton className="h-4 w-40" />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-3 w-48" />
      </div>
      <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
    </div>
  );
}

/** Baris notifikasi (dot warna + judul + pesan + tanggal). */
function NotifikasiRow() {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
      <Skeleton className="mt-2 h-2 w-2 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-1">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-3/4" />
        <Skeleton className="h-3 w-20" />
      </div>
      <Skeleton className="h-5 w-10 shrink-0 rounded-full" />
    </div>
  );
}

export function PimpinanPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header */}
      <div>
        <Skeleton className="h-6 w-44" />
        <Skeleton className="mt-1 h-4 w-60" />
      </div>

      {/* 2. Stats Cards — 3 kartu readiness */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      {/* 3. Rincian Kesiapan Aset */}
      <SkeletonCard>
        <div className="p-4 pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-40" />
            </div>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-7 w-20 rounded-lg"
                  style={i === 0 ? { backgroundColor: "var(--color-primary)" } : undefined}
                />
              ))}
            </div>
            <Skeleton className="h-10 w-36 rounded-lg" />
          </div>
        </div>
        <div className="p-6 pt-0">
          <SkeletonTable
            columns={[1, 2, 3, 4, 5, 6, 7]}
            rows={10}
            cardRows={4}
            headClassNames={["w-32"]}
            cellClassNames={[
              "text-left",
              "text-left",
              "text-left",
              "text-left",
              "text-left",
              "text-left",
              "text-left",
            ]}
          />
        </div>
      </SkeletonCard>

      {/* 4. Kesiapan per Kategori Aset */}
      <SkeletonCard>
        <div className="flex items-center gap-2 p-4 pb-3">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-5 w-48" />
        </div>
        <div className="space-y-4 p-6 pt-0">
          {Array.from({ length: 4 }).map((_, i) => (
            <KesiapanKategoriRow key={i} />
          ))}
        </div>
      </SkeletonCard>

      {/* 5. Kepatuhan Personel */}
      <SkeletonCard>
        <div className="flex items-center justify-between p-4 pb-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-5 w-36" />
          </div>
          <Skeleton className="h-8 w-36 rounded-lg" />
        </div>
        <div className="p-6 pt-0">
          <SkeletonTable
            columns={[1, 2, 3, 4, 5, 6]}
            rows={10}
            cardRows={3}
            cellClassNames={[
              "text-center",
              "text-left",
              "text-left",
              "text-center",
              "text-center",
              "text-center",
            ]}
          />
        </div>
      </SkeletonCard>

      {/* 6. Riwayat Perjalanan */}
      <SkeletonCard>
        <div className="flex items-center justify-between p-4 pb-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-5 w-36" />
          </div>
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
        <div className="space-y-4 p-6 pt-0">
          {Array.from({ length: 5 }).map((_, i) => (
            <RiwayatPerjalananRow key={i} />
          ))}
        </div>
      </SkeletonCard>

      {/* 7. Notifikasi Terbaru */}
      <SkeletonCard>
        <div className="flex items-center gap-2 p-4 pb-3">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-5 w-40" />
        </div>
        <div className="space-y-3 p-6 pt-0">
          {Array.from({ length: 5 }).map((_, i) => (
            <NotifikasiRow key={i} />
          ))}
        </div>
      </SkeletonCard>
    </div>
  );
}
