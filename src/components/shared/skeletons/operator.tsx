"use client";

import {
  Skeleton,
  SkeletonCard,
  SkeletonTable,
} from "@/components/ui/skeleton";

/**
 * Skeleton dashboard operasional (/operator) — mereplikasi struktur JSX
 * halaman asli agar tidak ada layout shift saat loading:
 *
 * 1. Page header (judul + subtitle)
 * 2. Grid 2 kolom — 2 kartu Kondisi Armada (header kartu + konten list unit)
 * 3. Kartu "Perlu Perawatan" (header + badge + baris item + blok BBM RIB 02)
 * 4. Baris filter armada (label + 4 chip)
 * 5. Tab bar (4 tab)
 * 6. Kartu konten tab (Jurnal RIB / Logbook Kapal / Logbook Darat)
 *    — header + info grid + 3 section berisi tabel
 *
 * Semua kelas Tailwind disalin dari halaman asli.
 */

/** Header kartu Kondisi Armada: ikon 9×9 + judul + badge standby. */
function ArmadaCardHeader() {
  return (
    <div className="pb-3 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-5 w-44" />
        </div>
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="mt-2 h-3 w-40" />
    </div>
  );
}

/** Grup list unit di dalam kartu Kondisi Armada (siap / dipakai / tidak standby). */
function ArmadaGroup({ rows }: { rows: number }) {
  return (
    <div>
      <Skeleton className="mb-2 h-3 w-24" />
      <div className="space-y-1.5">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
            <Skeleton className="h-4 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Kartu Kondisi Armada — meniru `KondisiArmadaCard`. */
function KondisiArmadaSkeleton() {
  return (
    <SkeletonCard>
      <ArmadaCardHeader />
      <div className="space-y-4 p-6 pt-0">
        <ArmadaGroup rows={3} />
        <div className="border-t border-slate-100 pt-3">
          <ArmadaGroup rows={2} />
        </div>
      </div>
    </SkeletonCard>
  );
}

/** Kartu "Perlu Perawatan" — meniru Card + CardHeader pb-3 + konten item. */
function PerluPerawatanSkeleton() {
  return (
    <SkeletonCard>
      <div className="pb-3">
        <div className="flex items-center gap-2">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <Skeleton className="h-5 w-32" />
        </div>
        <Skeleton className="ml-auto h-5 w-16 rounded-full" />
      </div>
      <div className="space-y-3 p-6 pt-0">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3"
          >
            <div className="space-y-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-28" />
            </div>
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
        ))}
        {/* Blok Pengisian BBM Terakhir — RIB 02 */}
        <div className="mt-1 rounded-lg bg-slate-50 p-3">
          <Skeleton className="mb-2 h-4 w-48" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="rounded-lg border border-slate-200 bg-white p-2 text-center"
              >
                <Skeleton className="mx-auto h-3 w-16" />
                <Skeleton className="mx-auto mt-1.5 h-4 w-10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </SkeletonCard>
  );
}

/** Baris filter armada: label + 4 chip (Semua/Mobil/Motor/Kapal). */
function FilterArmadaSkeleton() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Skeleton className="h-4 w-24" />
      <div className="flex flex-wrap gap-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton
            key={i}
            className="h-7 w-16 rounded-lg"
            style={i === 0 ? { backgroundColor: "var(--color-primary)" } : undefined}
          />
        ))}
      </div>
    </div>
  );
}

/** Tab bar (4 tab: Jurnal RIB / Logbook Kapal / Logbook Mobil / Logbook Motor). */
function TabBarSkeleton() {
  return (
    <div className="border-b border-slate-200">
      <div className="-mb-px flex flex-wrap gap-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="flex items-center gap-2 border-b-2 px-4 py-3 text-sm"
            style={{
              borderColor: i === 0 ? "var(--color-primary)" : "transparent",
            }}
          >
            <Skeleton className="h-4 w-4" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Section judul (SectionTitle asli: `text-lg font-semibold`). */
function SectionSkeleton() {
  return (
    <div className="flex items-center gap-2">
      <Skeleton className="h-5 w-5" />
      <Skeleton className="h-5 w-48" />
    </div>
  );
}

/**
 * Kartu konten tab — meniru struktur `KartuJurnalRIBUnit` /
 * `KartuLogbookKapal` / `KartuLogbookDarat`:
 * header (ikon + judul + link detail + badge), info grid,
 * lalu 3 section berisi tabel (masing-masing 10 baris).
 */
function UnitCardSkeleton() {
  return (
    <SkeletonCard>
      <div className="pb-3 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5" />
            <Skeleton className="h-5 w-40" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-5 w-24 rounded-full" />
          </div>
        </div>
      </div>
      <div className="space-y-4 p-6 pt-0">
        {/* Grid info unit (Jenis/Tahun/Sisa Endurance/Waktu Operasi, dst.) */}
        <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
        {Array.from({ length: 3 }).map((_, s) => (
          <div key={s}>
            <SectionSkeleton />
            <div className="mt-4">
              <SkeletonTable
                columns={[1, 2, 3, 4]}
                rows={10}
                cardRows={3}
              />
            </div>
          </div>
        ))}
      </div>
    </SkeletonCard>
  );
}

export function OperatorPageSkeleton() {
  return (
    <div className="space-y-4">
      {/* 1. Page Header */}
      <div>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="mt-1 h-4 w-64" />
      </div>

      {/* 2. Kondisi Armada — grid 2 kolom (1 kolom di mobile) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <KondisiArmadaSkeleton />
        <KondisiArmadaSkeleton />
      </div>

      {/* 3. Perlu Perawatan */}
      <PerluPerawatanSkeleton />

      {/* 4. Filter Armada */}
      <FilterArmadaSkeleton />

      {/* 5. Tab bar */}
      <TabBarSkeleton />

      {/* 6. Konten tab (kartu unit aktif) */}
      <div className="space-y-4">
        <UnitCardSkeleton />
      </div>
    </div>
  );
}
