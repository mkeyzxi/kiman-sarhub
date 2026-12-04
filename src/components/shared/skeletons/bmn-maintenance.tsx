"use client";

import {
  Skeleton,
  SkeletonFilterBar,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /bmn/maintenance (Tiket Maintenance) — mereplikasi struktur JSX
 * halaman asli:
 *
 * 1. Page header (judul + subtitle) + tombol "Buat Tiket"
 * 2. Grid 4 kartu statistik (StatCard `p-4` + ikon 12×12)
 * 3. Baris filter: search + select tingkat + select status + sort control
 * 4. Tabel tiket (6 kolom desktop; petugas & status disembunyikan di breakpoint) — 10 baris
 * 5. Blok "Detail Tiket Tingkat Tinggi" (baris peringatan merah)
 */

/** Baris tiket tingkat tinggi — meniru card `bg-rose-50 border-rose-200`. */
function TiketTinggiSkeleton() {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-rose-200 bg-rose-50 p-4">
      <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-5 w-20 rounded-full" />
        </div>
        <Skeleton className="h-3.5 w-full max-w-md" />
        <div className="flex items-center gap-4">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
    </div>
  );
}

export function BmnMaintenancePageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header + tombol Buat Tiket */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-60" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>

      {/* 2. Stats Cards — 4 kartu: Total | Menunggu | Diproses | Selesai */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      {/* 3. Search + Filter (input + select tingkat + select status + sort) */}
      <div className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonFilterBar selects={2} />
        {/* Penanda filter kartu aktif (meniru teks asli di bawah baris filter) */}
        <Skeleton className="mt-2 h-3 w-80" />
      </div>

      {/* 4. Tabel Tiket — 6 kolom: Judul | Aset | Petugas* | Tingkat | Status* | Tanggal | Aksi*
          (*sembunyikan di < xl / < lg seperti halaman asli) */}
      <div className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6]}
          rows={10}
          cardRows={4}
          cellClassNames={[
            "text-left",
            "text-left",
            "text-left",
            "text-center",
            "text-left",
            "text-center",
          ]}
        />

        {/* 5. Detail Tiket Tinggi */}
        <div className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200">
          <div className="space-y-3">
            <TiketTinggiSkeleton />
            <TiketTinggiSkeleton />
          </div>
        </div>
      </div>
    </div>
  );
}
