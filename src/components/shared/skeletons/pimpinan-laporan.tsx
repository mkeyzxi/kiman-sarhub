"use client";

import {
  Skeleton,
  SkeletonStatCard,
} from "@/components/ui/skeleton";

/**
 * Skeleton /pimpinan/laporan (Laporan & Analisis) — mereplikasi struktur JSX
 * halaman asli:
 *
 * 1. Page header (judul + subtitle) + select tahun + tombol "Export"
 * 2. Grid 4 kartu statistik (`sm:grid-cols-2`, ikon 12×12)
 * 3. Blok "Riwayat Operasi" — judul + subtitle + 3 baris event log
 * 4. Blok "Log Aktivitas" — judul + 3 baris log (ikon 8×8)
 * 5. Blok "Performa Unit" — judul + 3 baris ringkasan (ikon 10×10)
 */

export function PimpinanLaporanPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header + kontrol export */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Skeleton className="h-6 w-44" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-32 rounded-lg" />
          <Skeleton className="h-10 w-28 rounded-lg" />
        </div>
      </div>

      {/* 2. Stats Cards — 4 kartu: Readiness | Aset Standby | Total Operasi | Personel Aktif */}
      <div className="sm:grid sm:grid-cols-4 gap-4 grid grid-cols-1 sm:grid-cols-2">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>

      {/* 3. Riwayat Operasi */}
      <div className="sm:px-2">
        <div className="sm:mb-3 sm:flex sm:items-center sm:justify-between">
          <div className="sm:flex sm:items-center sm:gap-2">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="mt-2 h-3 w-32 sm:mt-0" />
        </div>
        <div className="sm:space-y-3 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex items-start gap-4 rounded-lg border border-slate-100 bg-slate-50 p-4"
            >
              <div className="w-14 shrink-0 space-y-0.5 text-center">
                <Skeleton className="mx-auto h-5 w-6" />
                <Skeleton className="mx-auto h-3 w-16" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-32" />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-5 w-20 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </div>

      {/* 4. Log Aktivitas */}
      <div className="sm:px-2">
        <div className="sm:mb-3 sm:flex sm:items-center sm:gap-2">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="sm:space-y-2 space-y-1.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex items-start gap-3 rounded-lg bg-slate-50 p-3"
            >
              <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 5. Performa Unit */}
      <div className="sm:px-2">
        <div className="sm:mb-3 sm:flex sm:items-center sm:gap-2">
          <Skeleton className="h-5 w-5" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="sm:space-y-3 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-lg bg-slate-50 p-3"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </div>
              <div className="space-y-1 text-right">
                <Skeleton className="ml-auto h-5 w-10" />
                <Skeleton className="ml-auto h-3 w-16" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
