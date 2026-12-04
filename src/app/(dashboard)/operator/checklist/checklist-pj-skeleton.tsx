"use client";

import { Skeleton } from "@/components/ui/skeleton";

/**
 * Skeleton kartu alur PJ (`KartuPJItem`) untuk /operator/checklist —
 * dipakai saat data kartu penanggung jawab sedang dimuat.
 */
export function KartuPJSkeleton() {
  return (
    <div className="sm:p-2 sm:rounded-sm sm:bg-slate-50">
      <div className="flex items-start gap-3">
        <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-5 w-20 shrink-0 rounded-full" />
      </div>
      <div className="mt-2 flex items-center justify-between rounded-lg bg-slate-50 p-1.5">
        <div className="min-w-0 flex-1 space-y-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-28" />
        </div>
        <Skeleton className="h-4 w-14 shrink-0 rounded-full" />
      </div>
      <div className="mt-2 flex items-center gap-1.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-1.5 flex-1 rounded-full" />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-12" />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <Skeleton className="h-3.5 w-3.5 rounded-full" />
        <Skeleton className="h-3 w-48" />
      </div>
    </div>
  );
}
