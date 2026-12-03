"use client";

import {
  Skeleton,
  SkeletonCard,
  SkeletonFilterBar,
  SkeletonPagination,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /operator/checklist — mereplikasi struktur JSX halaman asli:
 *
 * 1. Page header (judul + subtitle) + tombol "Buat Checklist" + badge draft
 * 2. Grid 4 kartu statistik (`lg:grid-cols-4`, ikon `sm:10×10`)
 * 3. Blok "Monitor Alur Kerusakan Kendaraan" (judul + tombol muat ulang + grid kartu PJ)
 * 4. Baris filter: search + 2 select + sort control
 * 5. Tabel checklist (8 kolom desktop) — 10 baris
 * 6. Pagination
 * 7. Kartu "Template Checklist Tersedia" (grid 2 kolom template + baris info)
 */

/** Kartu alur PJ (`KartuPJItem`) — avatar + nama/NIP + aset + progress 5 step + tiket. */
function KartuPJSkeleton() {
  return (
    <div className="sm:p-2 sm:rounded-sm sm:bg-slate-50">
      <div className="flex items-start gap-3">
        <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-5 w-20 shrink-0 rounded-full" />
      </div>
      <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-50 p-1.5">
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-28" />
        </div>
        <Skeleton className="h-4 w-14 shrink-0 rounded-full" />
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-1.5 flex-1 rounded-full" />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-12" />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-slate-200 p-2">
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-3 w-16" />
        </div>
        <Skeleton className="h-4 w-14 shrink-0 rounded-full" />
      </div>
    </div>
  );
}

export function ChecklistPageSkeleton() {
  return (
    <div className="sm:space-y-4 sm:mb-6 space-y-4">
      {/* 1. Page Header + aksi */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-3.5 w-52" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-40 rounded-lg" />
          <Skeleton className="h-10 w-40 rounded-lg" />
        </div>
      </div>

      {/* 2. Stats Cards — 4 kartu (grid 1 → 2 → 4) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 sm:gap-4">
        <SkeletonStatCard iconSize="sm" sub />
        <SkeletonStatCard iconSize="sm" />
        <SkeletonStatCard iconSize="sm" />
        <SkeletonStatCard iconSize="sm" sub />
      </div>

      {/* 3. Monitor Alur Kerusakan Kendaraan */}
      <div className="sm:space-y-3 space-y-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-56" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-28 rounded-full" />
            <Skeleton className="h-6 w-24 rounded-lg sm:h-6" />
          </div>
        </div>
        <div className="sm:grid sm:grid-cols-2 sm:grid-cols-3 gap-3 grid grid-cols-1">
          <KartuPJSkeleton />
          <KartuPJSkeleton />
        </div>
      </div>

      {/* 4. Search + Filter (input + select jenis + select status + sort) */}
      <div className="sm:px-2 pt-2 pb-3 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonFilterBar selects={2} />
      </div>

      {/* 5. Tabel Checklist — 8 kolom: Unit | Nama Referensi | Jenis | Pemeriksa | Progress | Status | Kerusakan | Berita Acara | Aksi
          (kolom Jenis disembunyikan di bawah xl) */}
      <div className="sm:px-2">
        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6, 7, 8, 9]}
          rows={10}
          cardRows={4}
          cellClassNames={[
            "text-left",
            "text-left",
            "text-center",
            "text-left",
            "text-center",
            "text-center",
            "text-center",
            "text-center",
            "text-center",
          ]}
        />
        {/* 6. Pagination */}
        <div className="sm:px-2 pt-3">
          <SkeletonPagination />
        </div>
      </div>

      {/* 7. Template Checklist */}
      <div className="sm:px-2 pt-3 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonCard>
          <div className="p-4 pb-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-48" />
            </div>
          </div>
          <div className="p-6 pt-0">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="sm:p-2 sm:rounded-sm sm:border sm:border-slate-200 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-4 w-14 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-48" />
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-8 w-1/2 rounded-lg" />
                    <Skeleton className="h-8 w-1/2 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
            {/* Baris info catatan */}
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 sm:flex">
              <Skeleton className="h-2.5 w-2 shrink-0" />
              <div className="w-full space-y-1">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          </div>
        </SkeletonCard>
      </div>
    </div>
  );
}
