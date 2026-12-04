"use client";

import {
  Skeleton,
  SkeletonFilterBar,
  SkeletonPagination,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /admin/log-aktivitas (Log Aktivitas) — mereplikasi struktur JSX
 * halaman asli:
 *
 * 1. Page header (judul + subtitle)
 * 2. Baris filter: input pencarian + select kategori modul
 * 3. Baris rentang tanggal (2 input date + tombol reset)
 * 4. Header daftar ("Riwayat Log Aktivitas" + info jumlah)
 * 5. Tabel log 7 kolom (Waktu | Aksi | Target/Modul | Kategori | Aktor | Status | Detail)
 *    — 10 baris, mobile card 4 baris × 2 field
 * 6. Pagination
 */

export function LogAktivitasPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header */}
      <div>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-1 h-4 w-72" />
      </div>

      {/* 2. Search + select kategori */}
      <div className="sm:px-2 sm:space-y-3 space-y-4">
        <SkeletonFilterBar
          selects={1}
          lastSelectClassName="w-auto min-w-40 sm:w-52"
        />

        {/* 3. Rentang tanggal + reset */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-44 rounded-lg" />
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-10 w-44 rounded-lg" />
          </div>
          <Skeleton className="h-8 w-28 rounded-lg border border-slate-200" />
        </div>
      </div>

      {/* 4-6. Header daftar + Tabel + Pagination */}
      <div className="sm:px-2 sm:pt-4 sm:pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-4 w-44" />
          </div>
          <Skeleton className="h-3 w-40" />
        </div>

        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6, 7]}
          rows={10}
          cardRows={4}
          previewFields={2}
          bordered={false}
          headClassNames={[
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-right",
          ]}
          cellClassNames={[
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-right",
          ]}
        />

        <div className="mt-4">
          <SkeletonPagination />
        </div>
      </div>
    </div>
  );
}
