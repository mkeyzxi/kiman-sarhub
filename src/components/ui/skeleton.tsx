"use client";

import * as React from "react";
import LoadingSkeleton, { SkeletonTheme } from "react-loading-skeleton";
import "react-loading-skeleton/dist/skeleton.css";
import { cn } from "@/lib/utils";

/**
 * Primitif skeleton berbasis library `react-loading-skeleton`.
 *
 * Semua primitif di bawah hanya menggambar blok (tidak menerima children),
 * sehingga tata letak/struktur harus direplikasi secara eksplisit di
 * skeleton halaman (`src/components/shared/skeletons/*`) agar sama persis
 * dengan UI asli — tinggi, lebar, radius, dan spacing diusahakan identik
 * untuk menghindari layout shift saat transisi loading → konten.
 */

export type SkeletonProps = React.HTMLAttributes<HTMLSpanElement>;

/**
 * Baris/sel skeleton. `react-loading-skeleton` merender `<span>` dengan
 * `display: inline-flex` + lebar default `100%` — sama seperti baris teks
 * nyata, jadi aman dipakai untuk sel tabel dan baris teks.
 *
 * Warna memakai CSS variable Tailwind sehingga konsisten dengan tema
 * (default: `bg-slate-200`, highlight `bg-slate-100`).
 */
function Skeleton({ className, style, ...props }: SkeletonProps) {
  return (
    <SkeletonTheme
      baseColor="var(--color-skeleton, #e2e8f0)"
      highlightColor="var(--color-skeleton-highlight, #f1f5f9)"
    >
      <LoadingSkeleton
        className={cn("inline-flex w-full", className)}
        style={style}
        {...props}
      />
    </SkeletonTheme>
  );
}

/**
 * Kartu skeleton — mereplikasi struktur `Card` asli
 * (`rounded-lg border border-slate-200 bg-white`, default `p-6`).
 * Dipakai sebagai wadah blok konten, misalnya skeleton halaman yang
 * meniru Card berisi tabel/rincian.
 */
function SkeletonCard({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200 bg-white p-6 overflow-hidden",
        className
      )}
      {...props}
    />
  );
}

/** Skeleton CardHeader (`p-4`, spasi antar elemen 1.5). */
function SkeletonCardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col space-y-1.5 p-4", className)}
      {...props}
    />
  );
}

/** Skeleton CardTitle (`text-lg font-semibold`, `p-4` bawaan CardHeader). */
function SkeletonCardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return <Skeleton className={cn("h-5 text-lg", className)} {...props} />;
}

/** Skeleton CardDescription (`text-sm text-slate-500`). */
function SkeletonCardDescription({
  className,
  ...props
}: React.HTMLAttributes<HTMLParagraphElement>) {
  return <Skeleton className={cn("h-4 text-sm", className)} {...props} />;
}

/** Skeleton CardContent (`p-6 pt-0`). */
function SkeletonCardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-6 pt-0", className)} {...props} />;
}

/** Skeleton CardFooter (`flex items-center p-6 pt-0`). */
function SkeletonCardFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("flex items-center p-6 pt-0", className)} {...props} />
  );
}

/**
 * Kartu statistik skeleton — mereplikasi struktur StatCard asli:
 * `Card p-4` + ikon kotak (bisa 8×8 / 10×10 / 12×12) + kolom nilai/label.
 * `iconSize`: "sm" (h-8 w-8) | "md" (h-10 w-10) | "lg" (h-12 w-12).
 */
function SkeletonStatCard({
  className,
  iconSize = "md",
  sub,
}: {
  className?: string;
  iconSize?: "sm" | "md" | "lg";
  sub?: boolean;
}) {
  const icon =
    iconSize === "sm" ? "h-8 w-8" : iconSize === "lg" ? "h-12 w-12" : "h-10 w-10";
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200 bg-white p-4",
        className
      )}
    >
      <div className="flex items-center gap-4">
        <Skeleton className={cn(icon, "shrink-0 rounded-lg")} />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
          {sub && <Skeleton className="h-3 w-1/2" />}
        </div>
      </div>
    </div>
  );
}

/**
 * Baris filter skeleton — mereplikasi baris search + select + sort asli:
 * input `h-10` + select `h-10` + kontrol sort `h-10`, vertikal di mobile,
 * horizontal mulai `sm`.
 */
function SkeletonFilterBar({
  className,
  selects = 1,
  /** Lebar select terakhir (skeleton sort control) — default `sm:w-48`. */
  lastSelectClassName = "w-auto min-w-40 sm:w-48",
  /** Lebar select di tengah (selain yang terakhir) — default `sm:w-40`. */
  middleSelectClassName = "sm:w-40",
}: {
  className?: string;
  /** Jumlah dropdown/select di samping field pencarian. */
  selects?: number;
  lastSelectClassName?: string;
  middleSelectClassName?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row",
        className
      )}
    >
      <Skeleton className="h-10 w-full flex-1 rounded-lg" />
      {Array.from({ length: selects }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            "h-10 rounded-lg",
            i === selects - 1 ? lastSelectClassName : middleSelectClassName
          )}
        />
      ))}
    </div>
  );
}

/**
 * Tabel skeleton generik — mereplikasi struktur `ResponsiveTable`:
 * tabel desktop (`hidden lg:block`) + daftar kartu mobile (`lg:hidden`).
 * Setiap baris skeleton = 44px (identik `py-2.5` tinggi baris tabel asli),
 * jumlah baris default 10.
 */
function SkeletonTable({
  columns,
  rows = 10,
  cardRows = 4,
  /** Jumlah field preview di kartu mobile (default 4 = `grid-cols-2` × 2 baris). */
  previewFields = 4,
  /**
   * Beralur ke wrapper border `rounded-lg border border-slate-200` pada
   * tabel desktop (default true). Set false untuk halaman yang meletakkan
   * tabel di luar Card (flat) agar tidak ada border/rounded wrapper.
   */
  bordered = true,
  className,
  headClassNames,
  cellClassNames,
}: {
  /** Nomor urut kolom (1..n) — urutan kolom di atas adalah urutannya. */
  columns: number[];
  rows?: number;
  cardRows?: number;
  /** Jumlah field preview di kartu mobile (mis. 2 untuk `cardPreviewCount={2}`). */
  previewFields?: number;
  /** false = halaman flat (tanpa Card wrapper) — wrapper tidak diberi border. */
  bordered?: boolean;
  className?: string;
  headClassNames?: string[];
  cellClassNames?: string[];
}) {
  return (
    <div className={className}>
      {/* Desktop: tabel */}
      <div
        className={cn(
          "hidden lg:block",
          bordered && "overflow-hidden rounded-lg border border-slate-200"
        )}
      >
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50">
              {columns.map((c) => (
                <th
                  key={c}
                  className={cn(
                    "whitespace-nowrap px-4 py-3 text-left align-middle font-medium text-slate-500",
                    c % 2 === 0 && "text-center",
                    headClassNames?.[c - 1]
                  )}
                >
                  <Skeleton className="h-3.5 w-14" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, r) => (
              <tr
                key={r}
                className={cn("border-b border-slate-200", r === rows - 1 && "border-b-0")}
              >
                {columns.map((c, i) => (
                  <td
                    key={i}
                    className={cn(
                      "px-4 py-2.5 align-middle",
                      i % 2 === 1 && "text-center",
                      cellClassNames?.[i]
                    )}
                  >
                    <Skeleton
                      className={cn(
                        "h-4 w-full",
                        i % 2 === 0 ? "max-w-32" : "max-w-20",
                        cellClassNames?.[i]
                      )}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile & tablet: kartu */}
      <ul className="space-y-2 lg:hidden">
        {Array.from({ length: cardRows }).map((_, r) => (
          <li
            key={r}
            className="rounded-lg border border-slate-200 bg-white p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
              {Array.from({ length: previewFields }).map((_, f) => (
                <div key={f} className="min-w-0 space-y-1">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
            <Skeleton className="mt-2 h-3.5 w-24" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Skeleton pagination — mereplikasi baris `Pagination` asli:
 *   - "Menampilkan X-Y dari Z item"
 *   - "Item per halaman:" + select w-20
 *   - Nav: 6 tombol icon-sm (h-8 w-8) + tombol nomor halaman (h-8 min-w-[2rem])
 */
function SkeletonPagination({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      {/* Kiri: info menampilkan */}
      <Skeleton className="h-4 w-48 sm:w-auto" />
      {/* Kanan: item per halaman + nav */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-10 w-20 rounded-lg" />
        </div>
        <div className="flex items-center gap-1">
          {/* 6 tombol nav (icon-sm h-8 w-8) + tombol halaman (min-w-[2rem]) */}
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={`nav-${i}`} className="h-8 w-8 rounded-md" />
          ))}
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton
              key={`page-${i}`}
              className={cn(
                "h-8 min-w-[2rem] rounded-md",
                i === 0 && "bg-primary/20"
              )}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export {
  Skeleton,
  SkeletonCard,
  SkeletonCardHeader,
  SkeletonCardTitle,
  SkeletonCardDescription,
  SkeletonCardContent,
  SkeletonCardFooter,
  SkeletonStatCard,
  SkeletonFilterBar,
  SkeletonTable,
  SkeletonPagination,
};
