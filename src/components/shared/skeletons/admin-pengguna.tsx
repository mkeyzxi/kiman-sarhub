"use client";

import {
  Skeleton,
  SkeletonFilterBar,
  SkeletonPagination,
  SkeletonStatCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton /admin/pengguna (Kelola Pengguna) — mereplikasi struktur JSX
 * halaman asli:
 *
 * 1. Page header (judul + subtitle) + tombol "Tambah Pengguna"
 * 2. Grid 3 kartu statistik (`lg:grid-cols-3`, ikon 12×12, semua punya subText)
 * 3. Baris filter: search + select role + sort control
 * 4. Header daftar ("Daftar Pengguna Sistem" + info jumlah)
 * 5. Tabel pengguna (6 kolom desktop: Nama | NIP | Email | Role | Status | Aksi;
 *    nama & status disembunyikan di kartu mobile, aksi di < lg) — 10 baris
 * 6. Pagination
 */

export function AdminPenggunaPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header + tombol Tambah Pengguna */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Skeleton className="h-6 w-32" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-10 w-44 rounded-lg" />
      </div>

      {/* 2. Stats Cards — 3 kartu: Total Pengguna | Admin IT | Akun Nonaktif */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SkeletonStatCard sub />
        <SkeletonStatCard sub />
        <SkeletonStatCard sub />
      </div>

      {/* 3. Search + Filter — input (flex-1) + select role (sm:w-56) + sort chip (sm:w-40) */}
      <div className="sm:px-2 sm:space-y-3 space-y-4">
        <SkeletonFilterBar
          selects={2}
          middleSelectClassName="sm:w-56"
          lastSelectClassName="w-auto min-w-40 sm:w-40"
        />
      </div>

      {/* 4-6. Header daftar + Tabel + Pagination */}
      <div className="sm:px-2 sm:pt-4 sm:pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-3 w-48" />
        </div>
        <SkeletonTable
          columns={[1, 2, 3, 4, 5, 6]}
          rows={10}
          cardRows={4}
          previewFields={2}
          bordered={false}
          headClassNames={["", "", "", "", "", "text-right"]}
          cellClassNames={[
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-left",
            "text-right",
          ]}
        />
        {/* 6. Pagination */}
        <div className="mt-4">
          <SkeletonPagination />
        </div>
      </div>
    </div>
  );
}
