"use client";

import {
  Skeleton,
  SkeletonFilterBar,
  SkeletonPagination,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /pimpinan/audit (Pemantauan Kepatuhan) — mereplikasi struktur
 * JSX halaman asli:
 *
 * 1. Page header (judul + 2 baris subtitle)
 * 2. Grid 3 kartu statistik (kartu `p-6 sm:p-4` + ikon 12×12)
 * 3. Baris filter: search + select periode + select kategori + sort control
 * 4. Tabel kepatuhan (7 kolom desktop; nama & jabatan disembunyikan di
 *    card mobile) — 10 baris
 * 5. Pagination
 */

export function PimpinanAuditPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header */}
      <div>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-1 h-4 w-64" />
        <div className="mt-1 space-y-1">
          <Skeleton className="h-3 w-full max-w-3xl" />
          <Skeleton className="h-3 w-5/6" />
        </div>
      </div>

      {/* 2. Stats Cards — 3 kartu: Total Personel | Rata-rata Skor | Pelanggaran */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SkeletonStatCard className="p-4 sm:p-4" />
        <SkeletonStatCard className="p-4 sm:p-4" />
        <SkeletonStatCard className="p-4 sm:p-4" />
      </div>

      {/* 3. Filter (input + select periode + select kategori + sort) */}
      <div className="sm:px-2 pt-2 pb-3 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonFilterBar selects={2} />
        {/* Penanda filter kartu aktif */}
        <Skeleton className="mt-2 h-3 w-72" />
      </div>

      {/* 4. Tabel Kepatuhan — 7 kolom: Ranking | Nama* | Jabatan* | Aset Rusak | Checklist | Keterangan | Skor
          (*sembunyikan di card mobile seperti halaman asli) */}
      <div className="sm:px-2">
        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6, 7]}
          rows={10}
          cardRows={4}
          cellClassNames={[
            "text-center",
            "text-left",
            "text-left",
            "text-center",
            "text-center",
            "text-left",
            "text-center",
          ]}
        />
        {/* 5. Pagination */}
        <div className="sm:px-2 pt-3 border-t sm:border-t-sm sm:border-slate-200">
          <SkeletonPagination />
        </div>
      </div>
    </div>
  );
}
