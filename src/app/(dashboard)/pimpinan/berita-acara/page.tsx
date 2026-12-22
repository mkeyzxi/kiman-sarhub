// "use client";

// import Link from "next/link";
// import { useMemo, useState, useEffect } from "react";
// import { FileText, Send, CheckCircle2, XCircle, Search, Clock } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { Badge } from "@/components/ui/badge";
// import { ResponsiveTable } from "@/components/shared/responsive-table";
// import { formatTanggal } from "@/lib/domain-helpers";
// import { cn } from "@/lib/utils";
// import { useAsets, useBeritaAcara } from "@/components/shared/use-supabase-data";
// import { DataError, DataEmpty } from "@/components/shared/data-state";
// import { PimpinanBeritaAcaraPageSkeleton } from "@/components/shared/skeletons/pimpinan-berita-acara";
// import type { BeritaAcaraMapped } from "@/components/shared/supabase-mock-mapper";
// import { usePagination } from "@/hooks/use-pagination";
// import { SortControl } from "@/components/ui/sort-control";

// const statusVariant: Record<
//   string,
//   "warning" | "default" | "success" | "danger"
// > = {
//   Draf: "default",
//   Diserahkan: "warning",
//   Diproses: "default",
//   Disetujui: "success",
//   Ditolak: "danger",
// };

// export default function BeritaAcaraPimpinanPage() {
//   /** Token pemicu scroll ke tabel berita acara setelah kartu diklik. */
//   const [tokenScroll, setTokenScroll] = useState(0);
//   /** Filter status yang dipilih dari kartu statistik. */
//   const [statusFilter, setStatusFilter] = useState("Semua");
//   /** Urutkan berdasarkan tanggal: terbaru (desc) atau terlama (asc) */
//   const [sortBy, setSortBy] = useState("tanggal");
//   const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

//   // Semua data langsung dari Supabase — KAKANSAR melihat berita acara
//   // segera setelah operator menyerahkan ke BMN (RLS policy ba_select).
//   // Draf operator TIDAK ditampilkan — aset milik PJ sampai diserahkan.
//   const { data, loading, error, refetch } = useBeritaAcara();

//   // Master aset — sumber "Nama Referensi" dari asetId/nama aset di BA.
//   const { data: asetSemua } = useAsets();
//   const asetById = useMemo(
//     () => new Map(asetSemua.map((a) => [a.id, a])),
//     [asetSemua]
//   );

//   /** Nama referensi BA: ikut asetId, fallback nama resmi. Kosong bila sama. */
//   const referensiBA = (ba: BeritaAcaraMapped): string => {
//     const aset =
//       (ba.asetId ? asetById.get(ba.asetId) : undefined) ??
//       asetSemua.find((a) => a.nama === ba.namaAset);
//     const referensi = aset?.namaReferensi?.trim() ?? "";
//     return referensi && referensi !== ba.namaAset ? referensi : "";
//   };

//   // Urutkan berita acara: terbaru (desc) atau terlama (asc) berdasarkan tanggal
//   const alurAktif = data
//     .filter((b) => b.status !== "Draf")
//     .sort((a, b) => {
//       const aTgl = new Date(a.tanggal).getTime();
//       const bTgl = new Date(b.tanggal).getTime();
//       return sortDir === "desc" ? bTgl - aTgl : aTgl - bTgl;
//     });

//   const alurAktifTerfilter = alurAktif.filter((ba) => {
//     const q = statusFilter === "Semua" ? "" : ba.status.toLowerCase();
//     const matchQuery = q === "" || ba.status.toLowerCase().includes(q);
//     return matchQuery;
//   });

//   /** Paginasi tabel berita acara. */
//   const pagination = usePagination(alurAktifTerfilter.length, 20);

//   /** Klik kartu statistik → tabel difilter sesuai status kartu tersebut. */
//   const klikKartuStat = (status: string) => {
//     setStatusFilter(statusFilter === status ? "Semua" : status);
//     // Kembali ke halaman pertama supaya hasil filter langsung terlihat
//     // (bukan halaman terakhir dari daftar sebelumnya).
//     pagination.goToPage(1);
//     // Naikkan token scroll → efek di bawah menjalankan scroll SETELAH tabel
//     // selesai di-render ulang dengan hasil filter terbaru.
//     setTokenScroll((t) => t + 1);
//   };

//   /** Scroll ke tabel berita acara setelah kartu statistik diklik. */
//   useEffect(() => {
//     if (tokenScroll === 0) return;
//     const el = document.getElementById("berita-acara-table-target");
//     el?.scrollIntoView({ behavior: "smooth", block: "start" });
//   }, [tokenScroll]);

//   if (loading) {
//     return <PimpinanBeritaAcaraPageSkeleton />;
//   }
//   if (error) {
//     return (
//       <DataError
//         error={error}
//         onRetry={refetch}
//         label="Gagal memuat berita acara dari database"
//       />
//     );
//   }

//   return (
//     <div className="space-y-4">
//       {/* Page Header */}
//       <div>
//         <h1 className="text-lg font-bold text-slate-800">
//           Persetujuan Berita Acara
//         </h1>
//         <p className="mt-1 text-sm text-slate-500">
//           Tinjau template berita acara kerusakan aset, lalu acc atau tolak
//           sebelum Pengelola BMN membuat tiket maintenance
//         </p>
//       </div>

//       {/* Counters — klik = filter tabel + scroll ke hasil */}
//       <div className="sm:grid sm:grid-cols-3 gap-4 grid grid-cols-1">
//         {/* Menunggu Persetujuan */}
//         <div
//           onClick={() => klikKartuStat("Diproses")}
//           className={cn(
//             "sm:p-2 flex items-center gap-4 border-b sm:border-b sm:border-slate-200 sm:hover:sm:border-primary/50 transition-colors cursor-pointer",
//             statusFilter === "Diproses" && "border-primary ring-2 ring-primary"
//           )}
//         >
//           <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50">
//             <Send className="h-6 w-6 text-blue-600" />
//           </div>
//           <div>
//             <p className="text-lg font-bold text-slate-800">
//               {alurAktifTerfilter.filter((b) => b.status === "Diproses")
//                 .length}
//             </p>
//             <p className="text-sm text-slate-500">Menunggu Persetujuan</p>
//           </div>
//         </div>
//         {/* Disetujui */}
//         <div
//           onClick={() => klikKartuStat("Disetujui")}
//           className={cn(
//             "sm:p-2 flex items-center gap-4 border-b sm:border-b sm:border-slate-200 sm:hover:sm:border-primary/50 transition-colors cursor-pointer",
//             statusFilter === "Disetujui" && "border-primary ring-2 ring-primary"
//           )}
//         >
//           <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50">
//             <CheckCircle2 className="h-6 w-6 text-emerald-600" />
//           </div>
//           <div>
//             <p className="text-lg font-bold text-slate-800">
//               {alurAktifTerfilter.filter((b) => b.status === "Disetujui").length}
//             </p>
//             <p className="text-sm text-slate-500">Disetujui</p>
//           </div>
//         </div>
//         {/* Ditolak */}
//         <div
//           onClick={() => klikKartuStat("Ditolak")}
//           className={cn(
//             "sm:p-2 flex items-center gap-4 border-b sm:border-b sm:border-slate-200 sm:hover:sm:border-primary/50 transition-colors cursor-pointer",
//             statusFilter === "Ditolak" && "border-primary ring-2 ring-primary"
//           )}
//         >
//           <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-rose-50">
//             <XCircle className="h-6 w-6 text-rose-600" />
//           </div>
//           <div>
//             <p className="text-lg font-bold text-slate-800">
//               {alurAktifTerfilter.filter((b) => b.status === "Ditolak").length}
//             </p>
//             <p className="text-sm text-slate-500">Ditolak</p>
//           </div>
//         </div>
//       </div>

//       {/* Penanda filter aktif */}
//       {statusFilter !== "Semua" && (
//         <p className="mt-2 text-xs text-slate-500">
//           Filter kartu:{" "}
//           <span className="font-semibold text-primary">{statusFilter}</span>{" "}
//           — klik kartu statistik yang sama lagi untuk menghapus filter.
//         </p>
//       )}

//       {/* Sort by */}
//       <div className="sm:px-2 pt-2 pb-3 border-t sm:border-t-sm sm:border-slate-200">
//         <div className="flex flex-col sm:flex-row gap-2">
//           <SortControl
//             options={[
//               { value: "tanggal", label: "Tanggal" },
//               { value: "nomor", label: "Nomor" },
//             ]}
//             sortBy={sortBy}
//             sortDir={sortDir}
//             onChange={({ sortBy: s, sortDir: d }) => {
//               setSortBy(s);
//               setSortDir(d);
//             }}
//           />
//         </div>
//       </div>

//       {/* Tabel / Kartu */}
//       <div
//         id="berita-acara-table-target"
//         className="sm:px-2 pt-4 pb-4 border-t sm:border-t-sm sm:border-slate-200 scroll-mt-14 md:scroll-mt-16"
//       >
//         {alurAktifTerfilter.length === 0 ? (
//           <DataEmpty message={data.length > alurAktifTerfilter.length
//             ? "Berita acara belum masuk ke proses — draf milik penanggung jawab akan tampil setelah operator menyerahkannya ke Pengelola BMN."
//             : "Belum ada berita acara masuk. Berita acara muncul di sini setelah operator menyerahkan kerusakan aset ke Pengelola BMN."}
//           />
//         ) : (
//           <ResponsiveTable<BeritaAcaraMapped>
//             data={alurAktifTerfilter}
//             getKey={(ba) => ba.id}
//             cardTitle={(ba) => {
//               // Nama referensi ditampilkan di bawah nama resmi — bacaan
//               // pertama orang awam ("RIB 01 - 9 M", "motor tempel", dst.).
//               const referensi = referensiBA(ba);
//               return (
//                 <span className="block">
//                   {ba.namaAset}
//                   {referensi && (
//                     <span className="mt-0.5 block text-xs font-normal text-emerald-600">
//                       {referensi}
//                     </span>
//                   )}
//                 </span>
//               );
//             }}
//             cardSubtitle={(ba) =>
//               `${ba.nomor || "Nomor belum diisi"} — ${formatTanggal(ba.tanggal)}`
//             }
//             cardBadge={(ba) => (
//               <Badge variant={statusVariant[ba.status] ?? "default"}>
//                 {ba.status}
//               </Badge>
//             )}
//             emptyMessage="Tidak ada berita acara."
//             fields={[
//               {
//                 key: "nomor",
//                 header: "Nomor",
//                 render: (ba) =>
//                   ba.nomor || (
//                     <span className="text-slate-400">Belum diisi</span>
//                   ),
//               },
//               {
//                 key: "tanggal",
//                 header: "Tanggal",
//                 render: (ba) => formatTanggal(ba.tanggal),
//               },
//               {
//                 key: "aset",
//                 header: "Aset",
//                 render: (ba) => {
//                   const referensi = referensiBA(ba);
//                   return (
//                     <div className="min-w-0">
//                       {referensi && (
//                         <p className="text-sm font-medium text-emerald-600">
//                           {referensi}
//                         </p>
//                       )}
//                       <p className="font-medium text-slate-800">{ba.namaAset}</p>
//                       {ba.kodeAset && (
//                         <p className="font-mono text-xs text-slate-500">
//                           {ba.kodeAset}
//                         </p>
//                       )}
//                     </div>
//                   );
//                 },
//               },
//               {
//                 key: "pengaju",
//                 header: "Diserahkan Oleh",
//                 render: (ba) => ba.pengajuNama ?? ba.pelapor ?? "-",
//                 hideBelowLg: true,
//               },
//               {
//                 key: "status",
//                 header: "Status",
//                 render: (ba) => (
//                   <Badge variant={statusVariant[ba.status] ?? "default"}>
//                     {ba.status}
//                   </Badge>
//                 ),
//               },
//               {
//                 key: "aksi",
//                 header: "Aksi",
//                 render: (ba) => {
//                   // Pimpinan bisa melihat detail berita acara
//                   return (
//                     <Link href={`/pimpinan/berita-acara/${ba.id}`}>
//                       <Button
//                         variant="outline"
//                         size="sm"
//                       >
//                         Lihat Detail
//                       </Button>
//                     </Link>
//                   );
//                 },
//                 cellClassName: "text-right",
//                 hideOnCard: true,
//               },
//             ]}
//           />
//         )}
//       </div>
//     </div>
//   );
// }


"use client";

import Link from "next/link";
import { useMemo, useState, useEffect } from "react";
import { FileText, Send, CheckCircle2, XCircle, Search, Trash, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SortControl } from "@/components/ui/sort-control";
import { ResponsiveTable } from "@/components/shared/responsive-table";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { formatTanggal } from "@/lib/domain-helpers";
import { cn } from "@/lib/utils";
import { useAsets, useBeritaAcara, hapusBeritaAcara } from "@/components/shared/use-supabase-data";
import { hapusOverlayBeritaAcara } from "@/components/shared/berita-acara-store";
import { useLocalStorageValue } from "@/lib/use-local-storage";
import { DataError, DataEmpty } from "@/components/shared/data-state";
import { PimpinanBeritaAcaraPageSkeleton } from "@/components/shared/skeletons/pimpinan-berita-acara";
import type { BeritaAcaraMapped } from "@/components/shared/supabase-mock-mapper";
import { useDebounce } from "@/hooks/use-debounce";
import { usePagination } from "@/hooks/use-pagination";

const statusVariant: Record<
  string,
  "warning" | "default" | "success" | "danger"
> = {
  Draf: "default",
  Diserahkan: "warning",
  Diproses: "default",
  Disetujui: "success",
  Ditolak: "danger",
};

// ─── Komponen StatCard (Selaras dengan Halaman BMN) ──────────────────────────
function StatCard({
  label,
  value,
  icon: Icon,
  iconBg,
  iconColor,
  aktif,
  onClick,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  aktif?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={aktif}
      className={`group relative w-full cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
        aktif ? "z-10" : "hover:z-10"
      }`}
    >
      <Card
        className={cn(
          "h-full w-full p-4 transition-all",
          aktif
            ? "border-primary ring-2 ring-primary shadow-md"
            : "border-slate-200 group-hover:border-primary/60 group-hover:shadow-md"
        )}
      >
        <div className="flex items-center gap-4">
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-lg",
              iconBg
            )}
          >
            <Icon className={cn("h-6 w-6", iconColor)} />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold text-slate-800">{value}</p>
            <p
              className={cn(
                "text-sm",
                aktif ? "font-semibold text-primary" : "text-slate-500"
              )}
            >
              {label}
            </p>
          </div>
        </div>
      </Card>
    </button>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function BeritaAcaraPimpinanPage() {
  /** Token pemicu scroll ke tabel berita acara setelah kartu diklik. */
  const [tokenScroll, setTokenScroll] = useState(0);
  /** Pencarian teks bebas. */
  const [searchQuery, setSearchQuery] = useState("");
  /** Filter status yang dipilih dari kartu statistik / dropdown. */
  const [statusFilter, setStatusFilter] = useState("Semua");
  /** Urutkan berdasarkan tanggal atau nomor */
  const [sortBy, setSortBy] = useState("tanggal");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [hapusTarget, setHapusTarget] = useState<BeritaAcaraMapped | null>(null);
  const [sedangHapus, setSedangHapus] = useState(false);
  const [gagalHapus, setGagalHapus] = useState<string | null>(null);

  const userRole = useLocalStorageValue("userRole") as string | null;
  const boleHapus = userRole === "ADMIN_IT" || userRole === "PENGELOLA_BMN";

  const debouncedSearch = useDebounce(searchQuery, 300);

  // Semua data langsung dari Supabase — KAKANSAR melihat berita acara
  // segera setelah operator menyerahkan ke BMN (RLS policy ba_select).
  // Draf operator TIDAK ditampilkan — aset milik PJ sampai diserahkan.
  const { data, loading, error, refetch } = useBeritaAcara();

  // Master aset — sumber "Nama Referensi" dari asetId/nama aset di BA.
  const { data: asetSemua } = useAsets();
  const asetById = useMemo(
    () => new Map(asetSemua.map((a) => [a.id, a])),
    [asetSemua]
  );

  /** Nama referensi BA: ikut asetId, fallback nama resmi. Kosong bila sama. */
  const referensiBA = (ba: BeritaAcaraMapped): string => {
    const aset =
      (ba.asetId ? asetById.get(ba.asetId) : undefined) ??
      asetSemua.find((a) => a.nama === ba.namaAset);
    const referensi = aset?.namaReferensi?.trim() ?? "";
    return referensi && referensi !== ba.namaAset ? referensi : "";
  };

  // Urutkan berita acara aktif (non-Draf)
  const alurAktif = useMemo(() => {
    return [...data]
      .filter((b) => b.status !== "Draf")
      .sort((a, b) => {
        if (sortBy === "nomor") {
          const aNomor = (a.nomor || "").toLowerCase();
          const bNomor = (b.nomor || "").toLowerCase();
          return sortDir === "desc"
            ? bNomor.localeCompare(aNomor)
            : aNomor.localeCompare(bNomor);
        }
        const aTgl = new Date(a.tanggal).getTime();
        const bTgl = new Date(b.tanggal).getTime();
        return sortDir === "desc" ? bTgl - aTgl : aTgl - bTgl;
      });
  }, [data, sortBy, sortDir]);

  // Filter berdasarkan pencarian dan status
  const alurAktifTerfilter = useMemo(() => {
    const q = debouncedSearch.toLowerCase().trim();
    return alurAktif.filter((ba) => {
      const matchQuery =
        q === "" ||
        ba.namaAset.toLowerCase().includes(q) ||
        (ba.nomor || "").toLowerCase().includes(q) ||
        (ba.kodeAset || "").toLowerCase().includes(q) ||
        (ba.pengajuNama || ba.pelapor || "").toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "Semua" || ba.status === statusFilter;
      return matchQuery && matchStatus;
    });
  }, [alurAktif, debouncedSearch, statusFilter]);

  /** Paginasi tabel berita acara. */
  const pagination = usePagination(alurAktifTerfilter.length, 20);
  const paginatedBA = useMemo(
    () =>
      alurAktifTerfilter.slice(pagination.startIndex, pagination.endIndex),
    [alurAktifTerfilter, pagination.startIndex, pagination.endIndex]
  );

  // Hitung statistik dari alurAktif (bukan yang terfilter agar angka kartu tetap konsisten)
  const totalBA = alurAktif.length;
  const menungguPersetujuan = alurAktif.filter(
    (b) => b.status === "Diproses"
  ).length;
  const disetujui = alurAktif.filter((b) => b.status === "Disetujui").length;
  const ditolak = alurAktif.filter((b) => b.status === "Ditolak").length;

  /** Klik kartu statistik → tabel difilter sesuai status kartu tersebut. */
  const klikKartuStat = (status: string) => {
    setStatusFilter(statusFilter === status ? "Semua" : status);
    pagination.goToPage(1);
    setTokenScroll((t) => t + 1);
  };

  /** Scroll ke tabel berita acara setelah kartu statistik diklik. */
  useEffect(() => {
    if (tokenScroll === 0) return;
    const el = document.getElementById("berita-acara-table-target");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [tokenScroll]);

  const handleHapusBeritaAcara = (ba: BeritaAcaraMapped) => {
    setGagalHapus(null);
    setHapusTarget(ba);
  };

  const eksekusiHapusBeritaAcara = async () => {
    if (!hapusTarget) return;
    setSedangHapus(true);
    setGagalHapus(null);
    try {
      const berhasil = await hapusBeritaAcara(hapusTarget.id);
      if (berhasil) {
        hapusOverlayBeritaAcara(hapusTarget.id);
        void refetch();
        setHapusTarget(null);
      } else {
        setGagalHapus("Penghapusan ditolak database (RLS).");
      }
    } catch (e) {
      setGagalHapus(
        e instanceof Error ? e.message : "Gagal menghapus berita acara."
      );
    } finally {
      setSedangHapus(false);
    }
  };

  if (loading) {
    return <PimpinanBeritaAcaraPageSkeleton />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat berita acara dari database"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="sm:mb-3">
        <h1 className="text-lg font-bold text-slate-800">
          Persetujuan Berita Acara
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Tinjau template berita acara kerusakan aset, lalu acc atau tolak
          sebelum Pengelola BMN membuat tiket maintenance
        </p>
      </div>

      {/* Stat Cards — klik = filter tabel + scroll ke hasil */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total Berita Acara"
          value={totalBA}
          icon={FileText}
          iconBg="bg-primary-light dark:bg-orange-500/15"
          iconColor="text-primary dark:text-orange-400"
          aktif={statusFilter === "Semua"}
          onClick={() => klikKartuStat("Semua")}
        />
        <StatCard
          label="Menunggu Persetujuan"
          value={menungguPersetujuan}
          icon={Send}
          iconBg="bg-blue-50 dark:bg-blue-500/15"
          iconColor="text-blue-700 dark:text-blue-400"
          aktif={statusFilter === "Diproses"}
          onClick={() => klikKartuStat("Diproses")}
        />
        <StatCard
          label="Disetujui"
          value={disetujui}
          icon={CheckCircle2}
          iconBg="bg-emerald-50 dark:bg-emerald-500/15"
          iconColor="text-emerald-700 dark:text-emerald-400"
          aktif={statusFilter === "Disetujui"}
          onClick={() => klikKartuStat("Disetujui")}
        />
        <StatCard
          label="Ditolak"
          value={ditolak}
          icon={XCircle}
          iconBg="bg-rose-50 dark:bg-rose-500/15"
          iconColor="text-rose-700 dark:text-rose-400"
          aktif={statusFilter === "Ditolak"}
          onClick={() => klikKartuStat("Ditolak")}
        />
      </div>

      {/* Filter & Sort */}
      <div className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              aria-label="Cari berita acara berdasarkan aset, nomor surat, atau pengaju"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                pagination.goToPage(1);
              }}
              placeholder="Cari aset, nomor surat, atau pengaju…"
              className="pl-9"
            />
          </div>
          <Select
            aria-label="Filter status berita acara pimpinan"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              pagination.goToPage(1);
            }}
            className="sm:w-52"
          >
            <option value="Semua">Semua Status</option>
            <option value="Diserahkan">Diserahkan (Ke BMN)</option>
            <option value="Diproses">Menunggu Persetujuan</option>
            <option value="Disetujui">Disetujui</option>
            <option value="Ditolak">Ditolak</option>
          </Select>
          <SortControl
            options={[
              { value: "tanggal", label: "Tanggal" },
              { value: "nomor", label: "Nomor" },
            ]}
            sortBy={sortBy}
            sortDir={sortDir}
            onChange={({ sortBy: s, sortDir: d }) => {
              setSortBy(s);
              setSortDir(d);
            }}
          />
        </div>

        {/* Penanda filter aktif */}
        {statusFilter !== "Semua" && (
          <p className="mt-2 text-xs text-slate-500">
            Filter kartu:{" "}
            <span className="font-semibold text-primary">{statusFilter}</span>{" "}
            — klik kartu statistik yang sama lagi untuk menghapus filter.
          </p>
        )}
      </div>

      {/* Tabel / Kartu */}
      <div
        id="berita-acara-table-target"
        className="sm:px-2 pt-3 pb-4 border-t sm:border-t-sm sm:border-slate-200 scroll-mt-14 md:scroll-mt-16"
      >
        {alurAktif.length === 0 ? (
          <DataEmpty
            message={
              data.length > alurAktif.length
                ? "Berita acara belum masuk ke proses — draf milik penanggung jawab akan tampil setelah operator menyerahkannya ke Pengelola BMN."
                : "Belum ada berita acara masuk. Berita acara muncul di sini setelah operator menyerahkan kerusakan aset ke Pengelola BMN."
            }
          />
        ) : (
          <>
            <ResponsiveTable<BeritaAcaraMapped>
              data={paginatedBA}
              getKey={(ba) => ba.id}
              cardTitle={(ba) => {
                const referensi = referensiBA(ba);
                return (
                  <span className="block">
                    {ba.namaAset}
                    {referensi && (
                      <span className="mt-0.5 block text-xs font-normal text-emerald-600">
                        {referensi}
                      </span>
                    )}
                  </span>
                );
              }}
              cardSubtitle={(ba) =>
                `${ba.nomor || "Nomor belum diisi"} — ${formatTanggal(ba.tanggal)}`
              }
              cardBadge={(ba) => (
                <Badge variant={statusVariant[ba.status] ?? "default"}>
                  {ba.status}
                </Badge>
              )}
              emptyMessage="Tidak ada berita acara yang sesuai filter."
              fields={[
                {
                  key: "nomor",
                  header: "Nomor",
                  render: (ba) =>
                    ba.nomor || (
                      <span className="text-slate-400">Belum diisi</span>
                    ),
                },
                {
                  key: "tanggal",
                  header: "Tanggal",
                  render: (ba) => formatTanggal(ba.tanggal),
                },
                {
                  key: "aset",
                  header: "Aset",
                  render: (ba) => {
                    const referensi = referensiBA(ba);
                    return (
                      <div className="min-w-0">
                        {referensi && (
                          <p className="text-sm font-medium text-emerald-600">
                            {referensi}
                          </p>
                        )}
                        <p className="font-medium text-slate-800">
                          {ba.namaAset}
                        </p>
                        {ba.kodeAset && (
                          <p className="font-mono text-xs text-slate-500">
                            {ba.kodeAset}
                          </p>
                        )}
                      </div>
                    );
                  },
                  hideOnCard: true,
                },
                {
                  key: "pengaju",
                  header: "Diserahkan Oleh",
                  render: (ba) => ba.pengajuNama ?? ba.pelapor ?? "-",
                  hideBelowLg: true,
                },
                {
                  key: "status",
                  header: "Status",
                  render: (ba) => (
                    <Badge variant={statusVariant[ba.status] ?? "default"}>
                      {ba.status}
                    </Badge>
                  ),
                },
                {
                  key: "aksi",
                  header: "Aksi",
                  render: (ba) => (
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/pimpinan/berita-acara/${ba.id}`} title={`Tinjau detail berita acara ${ba.namaAset}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Lihat detail berita acara ${ba.namaAset}`}>
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </Link>
                      {boleHapus && (
                        <Button
                          variant="danger"
                          size="icon"
                          className="h-8 w-8"
                          aria-label={`Hapus ${ba.namaAset}`}
                          title={`Hapus berita acara ${ba.namaAset}`}
                          onClick={() => handleHapusBeritaAcara(ba)}
                        >
                          <Trash className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  ),
                  cellClassName: "text-right",
                  hideOnCard: true,
                },
              ]}
            />

            <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.totalPages}
                totalItems={alurAktifTerfilter.length}
                pageSize={pagination.pageSize}
                onPageChange={pagination.goToPage} startItem={0} endItem={0} hasPrevious={false} hasNext={false} onPageSizeChange={function (size: number): void {
                  throw new Error("Function not implemented.");
                } }            />
          </>
        )}
      </div>

      {/* Modal konfirmasi hapus berita acara */}
      {hapusTarget && (
        <ConfirmDeleteModal
          title="Hapus Berita Acara"
          message="Tindakan ini tidak dapat dibatalkan. Berita acara terkait akan dihapus dari database."
          targetLabel={`${hapusTarget.namaAset} — ${hapusTarget.id}`}
          isLoading={sedangHapus}
          errorMessage={gagalHapus}
          onDismissError={() => setGagalHapus(null)}
          onConfirm={() => eksekusiHapusBeritaAcara()}
          onCancel={() => setHapusTarget(null)}
        />
      )}
    </div>
  );
}