"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { SkeletonCard } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Komponen kecil untuk state data di halaman master data:
 * - `<DataLoading />` skeleton card saat loading (default)
 * - `<DataLoading variant="default">` untuk loading klasik dengan spinner
 * - `<DataError />` kartu error + tombol coba lagi (TANPA fallback mock)
 *
 * Pola pemakaian di halaman (hooks SEMUA dipanggil seragam di awal):
 *   const { data, loading, error, refetch } = useAsets();
 *   if (loading) return <DataLoading label="Memuat master aset…" />;
 *   if (error) return <DataError error={error} onRetry={refetch} />;
 */

export function DataLoading({
  label = "Memuat data…",
  variant = "skeleton-card",
  className,
  children,
}: {
  label?: string;
  variant?: "default" | "skeleton-card";
  className?: string;
  children?: React.ReactNode;
}) {
  if (variant === "skeleton-card") {
    if (children) {
      return (
        <div
          className={cn(
            "grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800",
            className
          )}
          role="status"
          aria-busy="true"
          aria-label={label}
        >
          <span className="sr-only">{label}</span>
          {children}
        </div>
      );
    }
    return (
      <div
        className={cn(
          "grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800",
          className
        )}
        role="status"
        aria-busy="true"
        aria-label={label}
      >
        <span className="sr-only">{label}</span>
        <SkeletonCard className="col-span-1" />
        <SkeletonCard className="h-24 col-span-1" />
        <SkeletonCard className="h-20 col-span-1" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-slate-200 bg-white py-16 text-center dark:border-slate-700 dark:bg-slate-800",
        className
      )}
      role="status"
      aria-busy="true"
    >
      <Loader2 className="h-6 w-6 animate-spin text-blue-600 dark:text-blue-400" aria-hidden="true" />
      <p className="text-sm text-slate-600 dark:text-slate-400">{label}</p>
    </div>
  );
}

export function DataError({
  error,
  onRetry,
  label = "Gagal memuat data dari database",
  className,
}: {
  error: string | null;
  onRetry?: () => void;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-red-200 bg-red-50 py-12 text-center dark:border-red-800/50 dark:bg-red-900/30",
        className
      )}
      role="alert"
    >
      <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" aria-hidden="true" />
      <div>
        <p className="text-sm font-semibold text-red-800 dark:text-red-300">{label}</p>
        {error && <p className="mt-1 text-xs text-red-700 dark:text-red-400">{error}</p>}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md bg-red-700 px-4 py-2 text-xs font-medium text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}

export function DataEmpty({
  message = "Belum ada data.",
  className,
}: {
  message?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200 bg-slate-50 py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400",
        className
      )}
    >
      {message}
    </div>
  );
}
