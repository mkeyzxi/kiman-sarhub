"use client";

import {
  Skeleton,
  SkeletonCardHeader,
  SkeletonCardContent,
  SkeletonStatCard,
} from "@/components/ui/skeleton";

/**
 * Skeleton /admin (Dashboard Admin) — mereplikasi struktur JSX halaman asli:
 *
 * 1. Page header (judul + subtitle) + tombol "Kelola Pengguna"
 * 2. Grid 4 kartu statistik (ikon 12×12; kartu 1 & 4 punya subText)
 * 3. Grid 2 kolom:
 *    - Card "Pengaturan Sistem" (4 baris setting: nama/kategori + badge)
 *    - Card "Log Aktivitas Terbaru" (6 baris log: dot warna + aksi + detail)
 *
 * Catatan: `Card` asli tidak punya padding bawaan; header memakai
 * `CardHeader` (p-4) dan isi memakai `CardContent` (p-6 pt-0).
 */

/** Baris setting — meniru `flex items-center justify-between p-3 bg-slate-50`. */
function SettingRowSkeleton() {
  return (
    <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
      <div className="min-w-0 space-y-1">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3 w-40" />
      </div>
      <Skeleton className="h-5 w-14 shrink-0 rounded-full" />
    </div>
  );
}

/** Baris log aktivitas — meniru `flex items-start gap-3 p-3 bg-slate-50`. */
function LogRowSkeleton() {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
      <Skeleton className="mt-2 h-2 w-2 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  );
}

export function AdminPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header + tombol Kelola Pengguna */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-60" />
        </div>
        <Skeleton className="h-10 w-40 rounded-lg" />
      </div>

      {/* 2. Stats Cards — 4 kartu (grid 1 → 2 → 4) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SkeletonStatCard sub />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard sub />
      </div>

      {/* 3. Grid 2 kolom: Pengaturan Sistem + Log Aktivitas */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Pengaturan Sistem — Card > CardHeader (judul + tombol ghost size sm) + CardContent */}
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <SkeletonCardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-36" />
            </div>
            {/* Tombol ghost size sm (h-8 px-3) */}
            <Skeleton className="h-8 w-28 rounded-lg border border-slate-200" />
          </SkeletonCardHeader>
          <SkeletonCardContent>
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <SettingRowSkeleton key={i} />
              ))}
            </div>
          </SkeletonCardContent>
        </div>

        {/* Log Aktivitas Terbaru — Card > CardHeader (judul + tombol "Lihat Semua Log") + CardContent */}
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <SkeletonCardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-40" />
            </div>
            {/* Tombol ghost size sm (h-8 px-3) */}
            <Skeleton className="h-8 w-32 rounded-lg border border-slate-200" />
          </SkeletonCardHeader>
          <SkeletonCardContent>
            <div className="space-y-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <LogRowSkeleton key={i} />
              ))}
            </div>
          </SkeletonCardContent>
        </div>
      </div>
    </div>
  );
}
