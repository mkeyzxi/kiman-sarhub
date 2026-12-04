"use client";

import {
  Skeleton,
  SkeletonTable,
} from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Skeleton /pimpinan/berita-acara (Persetujuan Berita Acara) — mereplikasi
 * struktur JSX halaman asli:
 *
 * 1. Page header (judul + 2 baris subtitle)
 * 2. 3 counter klikable (grid 1 kolom mobile, 3 kolom mulai sm —
 *    ikon 12×12 + nilai/label, border-b antar counter)
 * 3. Tabel berita acara (6 kolom desktop; pengaju & aksi disembunyikan
 *    pada breakpoint tertentu) — 10 baris
 */

/** Counter statistik — meniru struktur asli (ikon + angka/label + border-b). */
function CounterSkeleton() {
  return (
    <div className={cn("sm:p-2 flex items-center gap-4 border-b sm:border-b sm:border-slate-200")}>
      <Skeleton className="h-12 w-12 rounded-lg" />
      <div className="space-y-1">
        <Skeleton className="h-5 w-8" />
        <Skeleton className="h-4 w-36" />
      </div>
    </div>
  );
}

export function PimpinanBeritaAcaraPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header */}
      <div>
        <Skeleton className="h-6 w-52" />
        <div className="mt-1 space-y-1">
          <Skeleton className="h-4 w-full max-w-2xl" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>

      {/* 2. Counters — Menunggu Persetujuan | Disetujui | Ditolak */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <CounterSkeleton />
        <CounterSkeleton />
        <CounterSkeleton />
      </div>

      {/* 3. Tabel Berita Acara — 6 kolom: Nomor | Tanggal | Aset | Diserahkan Oleh* | Status | Aksi*
          (*sembunyikan di < lg / hanya desktop seperti halaman asli) */}
      <div className={cn("sm:px-2 pt-4 pb-4 border-t sm:border-t-sm sm:border-slate-200")}>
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
