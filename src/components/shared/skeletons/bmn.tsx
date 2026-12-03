"use client";

import {
  Skeleton,
  SkeletonFilterBar,
  SkeletonPagination,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /bmn (Master Data BMN) — mereplikasi struktur JSX halaman asli:
 *
 * 1. Page header (judul + subtitle) + tombol "Tambah Aset"
 * 2. Grid 5 kartu statistik (`sm:grid-cols-2 lg:grid-cols-4`, kartu `p-6`, ikon 10×10)
 * 3. Baris filter: search + select status + sort control
 * 4. Tabel aset (7 kolom desktop; kolom kategori, status & aksi disembunyikan
 *    pada breakpoint tertentu seperti halaman asli) — 10 baris
 * 5. Pagination
 */

export function BmnPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header + tombol Tambah Aset */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <Skeleton className="h-10 w-36 rounded-lg" />
      </div>

      {/* 2. Stats Cards — 5 kartu: Total | Standby | Sedang Digunakan | Rusak Berat | Rusak Ringan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonStatCard iconSize="sm" className="p-6" />
        <SkeletonStatCard iconSize="sm" className="p-6" />
        <SkeletonStatCard iconSize="sm" className="p-6" />
        <SkeletonStatCard iconSize="sm" className="p-6" />
        <SkeletonStatCard iconSize="sm" className="p-6" />
      </div>

      {/* 3. Search + Filter (input + select status + sort) */}
      <div className="sm:px-2 pt-4 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonFilterBar selects={1} />
      </div>

      {/* 4. Tabel aset — 7 kolom: NUP | Nama | Nama Referensi | Kategori* | Status* | Kondisi | Lokasi | Aksi*
          (*sembunyikan di < lg / < xl seperti halaman asli) */}
      <div className="sm:px-2 pt-4 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6, 7]}
          rows={10}
          cardRows={4}
          cellClassNames={[
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-center",
          ]}
        />
        {/* 5. Pagination */}
        <div className="sm:px-2 pt-4 border-t sm:border-t-sm sm:border-slate-200">
          <SkeletonPagination />
        </div>
      </div>
    </div>
  );
}
