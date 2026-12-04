"use client";

import {
  Skeleton,
  SkeletonCard,
  SkeletonFilterBar,
  SkeletonPagination,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Skeleton /operator/logbook — mereplikasi struktur JSX halaman asli:
 *
 * 1. Page header (judul + subtitle) + tombol "Tambah Logbook" (`h-10 px-4`)
 * 2. Grid 4 kartu statistik (`sm:grid-cols-4 gap-3`, StatCard `p-4` + ikon 12×12)
 * 3. Baris filter: search + select status + sort control
 * 4. Tabel logbook (9 kolom desktop) — 10 baris
 * 5. Pagination
 * 6. Kartu "Detail Logbook Terbaru" (header + 4 grid info + 4 kotak detail + kotak catatan)
 */

/** Halaman header: judul + subtitle, opsional tombol kanan (`h-10`). */
function PageHeaderSkeleton({ button }: { button?: boolean }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-4 w-52" />
      </div>
      {button && <Skeleton className="h-10 w-40 rounded-lg" />}
    </div>
  );
}

export function LogbookPageSkeleton() {
  return (
    <div className="sm:space-y-4 sm:mb-6 space-y-4">
      {/* 1. Page Header + tombol Tambah Logbook */}
      <PageHeaderSkeleton button />

      {/* 2. Stats Cards — 4 kartu (grid 1 kolom mobile, 4 mulai sm) */}
      <div className="sm:grid sm:grid-cols-4 gap-3 grid grid-cols-1">
        <SkeletonStatCard sub />
        <SkeletonStatCard />
        <SkeletonStatCard sub />
        <SkeletonStatCard />
      </div>

      {/* 3. Search + Filter (input + select status + sort) */}
      <div className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonFilterBar selects={1} />
      </div>

      {/* 4. Tabel Logbook — 9 kolom: Jam | Rute/Tujuan | Unit | Pengguna | Personel | Endurance | Durasi | Status | Aksi */}
      <div className={cn("sm:px-2")}>
        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6, 7, 8, 9]}
          rows={10}
          cardRows={4}
          cellClassNames={[
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-center",
            "text-center",
            "text-center",
            "text-left",
            "text-center",
          ]}
        />
        {/* 5. Pagination */}
        <div className={cn("sm:px-2 pt-3")}>
          <SkeletonPagination />
        </div>
      </div>

      {/* 6. Detail Logbook Terbaru */}
      <div className="sm:px-2 pt-3 border-t sm:border-t-sm sm:border-slate-200">
        <SkeletonCard>
          <div className="p-4 pb-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-40" />
            </div>
          </div>
          <div className="space-y-3 p-6 pt-0">
            {/* Grid info 4 kolom */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
            {/* 4 kotak detail (Rute/Tujuan/Operator/Personel) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="rounded-lg border border-slate-200 p-3"
                >
                  <Skeleton className="mb-1 h-3 w-16" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))}
            </div>
            {/* Kotak catatan (biru) */}
            <div className="rounded-lg bg-blue-50 p-4">
              <Skeleton className="mb-1 h-3 w-16" />
              <Skeleton className="h-4 w-full max-w-md" />
            </div>
            {/* Baris aksi: status + tombol */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-20 rounded-lg" />
                <Skeleton className="h-8 w-40 rounded-lg" />
              </div>
            </div>
          </div>
        </SkeletonCard>
      </div>
    </div>
  );
}
