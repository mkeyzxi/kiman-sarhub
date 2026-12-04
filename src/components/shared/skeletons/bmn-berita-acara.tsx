"use client";

import {
  Skeleton,
  SkeletonFilterBar,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /bmn/berita-acara — mereplikasi struktur JSX halaman asli:
 *
 * 1. Page header (judul + subtitle, lebar blok `sm:mb-3`)
 * 2. Grid 4 kartu statistik (gap-3, StatCard `p-4` + ikon 12×12)
 * 3. Baris filter: search + select status + sort control
 * 4. Tabel berita acara (6 kolom desktop; pengaju & aksi disembunyikan
 *    pada breakpoint tertentu) — 10 baris
 */

export function BmnBeritaAcaraPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header */}
      <div className="sm:mb-3">
        <Skeleton className="h-6 w-28" />
        <div className="mt-1 space-y-1">
          <Skeleton className="h-3.5 w-full max-w-2xl" />
          <Skeleton className="h-3.5 w-3/4" />
        </div>
      </div>

      {/* 2. Stat Cards — 4 kartu: Total | Menunggu Nomor Surat | Menunggu Acc | Disetujui */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      {/* 3. Filter (input + select status + sort) */}
      <div className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonFilterBar selects={1} />
        {/* Penanda filter kartu aktif */}
        <Skeleton className="mt-2 h-3 w-80" />
      </div>

      {/* 4. Tabel Berita Acara — 6 kolom: Tanggal | Aset | Diserahkan Oleh* | Status | Aksi*
          (*sembunyikan di < lg / hanya mobile card) */}
      <div className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6]}
          rows={10}
          cardRows={4}
          cellClassNames={[
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-right",
          ]}
        />
      </div>
    </div>
  );
}
