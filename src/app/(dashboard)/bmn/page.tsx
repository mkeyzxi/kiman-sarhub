"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Package,
  ShieldCheck,
  Users,
  Wrench,
  AlertTriangle,
  ShieldAlert,
  Trash,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable } from "@/components/shared/responsive-table";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SortControl } from "@/components/ui/sort-control";
import { Card } from "@/components/ui/card";
import { useDebounce } from "@/hooks/use-debounce";
import { usePagination } from "@/hooks/use-pagination";
import { useAsets, useLogbooks } from "@/components/shared/use-supabase-data";
import { DataError, DataEmpty } from "@/components/shared/data-state";
import { BmnPageSkeleton } from "@/components/shared/skeletons/bmn";
import { hapusAset } from "@/components/shared/db-writes";
import { useSesiUser } from "@/components/shared/use-session";
import {
  STATUS_ASET,
  STATUS_ASET_VARIANT,
  hitungStatusAsetLive,
  labelModelAset,
  nupTampil,
  namaReferensiAset,
} from "@/lib/domain-helpers";

export default function MasterDataBMNPage() {
  const ses = useSesiUser();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [sortBy, setSortBy] = useState("nama");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  /** Token pemicu scroll ke tabel aset setelah kartu statistik diklik. */
  const [tokenScroll, setTokenScroll] = useState(0);
  const [gagal, setGagal] = useState<string | null>(null);
  /** Target aset untuk modal konfirmasi hapus (null = modal tertutup). */

  const [hapusTarget, setHapusTarget] = useState<(typeof asetList)[number] | null>(null);

  const [sedangHapus, setSedangHapus] = useState(false);

  // Debounce search query
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Aset dari Supabase + logbook perjalanan (untuk status "hidup").
  const { data: asetList, loading, error, refetch } = useAsets();
  const { data: logbookList } = useLogbooks();

  /** Status aset secara live: turunkan "Sedang digunakan" dari logbook yang
   * belum kembali, bukan semata kolom status di database — sama persis dengan
   * statistik /operator/logbook. Statistik kartu, filter, dan tabel tabel di
   * bawah memakai nilai ini supaya selalu sepadan.
   */
  const statusLive = useMemo(
    () => hitungStatusAsetLive(asetList, logbookList),
    [asetList, logbookList]
  );
  /** Tampilkan status live pada tabel/kartu aset; kolom DB tetap untuk edit. */
  const statusEfektif = (aset: (typeof asetList)[number]) =>
    statusLive[aset.id] ?? aset.status;

/** Membuka modal konfirmasi hapus aset — hanya untuk ADMIN_IT & PENGELOLA_BMN.
   *  Eksekusi nyata dilakukan di eksekusiHapusAset setelah user konfirmasi. */
  const handleHapusAset = (aset: (typeof asetList)[number]) => {
    setGagal(null);
    setHapusTarget(aset);
  };

  /** Eksekusi penghapusan aset setelah user konfirmasi di modal. */
  const eksekusiHapusAset = async () => {
    if (!hapusTarget) return;
    setSedangHapus(true);
    setGagal(null);
    try {
      await hapusAset(hapusTarget.id, ses.id || "");
      setTokenScroll((t) => t + 1);
      void refetch();
      setHapusTarget(null);
    } catch (e) {
      setGagal(e instanceof Error ? e.message : "Gagal menghapus aset");
    } finally {
      setSedangHapus(false);
    }
  };

  // Filter aset dengan debounced search — status memakai nilai **live** (turunan logbook berjalan)
  // agar filter "Sedang digunakan" juga menemukan unit yang sedang dipakai walau kolom DB masih "Standby".
  const sortedAset = useMemo(() => {
    return [...asetList].sort((a, b) => {
      if (sortBy === "nama") {
        const aVal = a.nama.toLowerCase();
        const bVal = b.nama.toLowerCase();
        return sortDir === "desc" ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
      }
      // Fallback: sort by kode
      const aVal = a.kode.toLowerCase();
      const bVal = b.kode.toLowerCase();
      return sortDir === "desc" ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
    });
  }, [asetList, sortBy, sortDir]);

  const filteredAset = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    const isAdminIT = ses.role === "ADMIN_IT";
    return sortedAset.filter((aset) => {
      const effectiveStatus = statusLive[aset.id] ?? aset.status;
      if (!isAdminIT && effectiveStatus === "Dihapus") return false;
      const matchSearch =
        !q ||
        aset.nama.toLowerCase().includes(q) ||
        aset.kode.toLowerCase().includes(q) ||
        aset.nup.includes(debouncedSearch) ||
        (aset.kodeBarang ?? "").toLowerCase().includes(q) ||
        (aset.noPolisi ?? "").toLowerCase().includes(q) ||
        (aset.merk ?? "").toLowerCase().includes(q) ||
        (aset.tipe ?? "").toLowerCase().includes(q);
      const matchStatus =
        statusFilter === "Semua" || effectiveStatus === statusFilter;
      return matchSearch && matchStatus;
    });
  }, [sortedAset, debouncedSearch, statusFilter, statusLive, ses.role]);

  // Pagination - panggil sebelum early return (pakai jumlah hasil filter)
  const pagination = usePagination(filteredAset.length, 20);
  const paginatedAset = useMemo(
    () => filteredAset.slice(pagination.startIndex, pagination.endIndex),
    [filteredAset, pagination.startIndex, pagination.endIndex]
  );

  const isAdminIT = ses.role === "ADMIN_IT";
  const asetAktif = useMemo(
    () => asetList.filter((a) => a.status !== "Dihapus"),
    [asetList]
  );
  // Card Total Aset hanya menghitung aset aktif (tidak termasuk aset "Dihapus")
  const totalAset = asetAktif.length;
  // Hitung dari status **live** (turunan logbook), bukan kolom DB saja:
  // unit yang masih ada logbook "Sedang Digunakan"-nya tampil terpakai.
  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of asetList) {
      const st = statusLive[a.id] ?? a.status;
      counts[st] = (counts[st] ?? 0) + 1;
    }
    return counts;
  }, [asetList, statusLive]);
  const hitung = (status: string) => statusCounts[status] ?? 0;

  /** Pemetaan label kartu → nilai status sebenarnya (STATUS_ASET).
   * WAJIB karena label tampilan dan nilai status beda kapital:
   * kartu "Sedang Digunakan" vs status "Sedang digunakan" (d kecil).
   * Tanpa pemetaan ini, klik kartu menyetel filter ke nilai yang tak
   * pernah cocok → tabel selalu kosong.
   */
  const labelKeStatus: Record<string, string> = {
    "Total Aset": "Semua",
    Standby: "Standby",
    "Sedang Digunakan": "Sedang digunakan",
    Maintenance: "Maintenance",
    "Rusak Berat": "Rusak Berat",
    "Rusak Ringan": "Rusak Ringan",
    "Aset Dihapus": "Dihapus",
  };

  const klikKartuStat = (label: string) => {
    const statusTarget = labelKeStatus[label] ?? "Semua";
    // Toggle: klik kartu yang statusnya sama dengan filter aktif → reset "Semua"
    if (statusFilter === statusTarget) {
      setStatusFilter("Semua");
    } else {
      setStatusFilter(statusTarget);
    }
    // Naikkan token scroll → efek di bawah menjalankan scroll SETELAH tabel
    // selesai di-render ulang dengan hasil filter terbaru.
    setTokenScroll((t) => t + 1);
  };

  /**
   * Scroll ke tabel aset setelah kartu statistik diklik.
   * Dipakai token (angka) alih-alih boolean supaya scroll tetap berjalan
   * walau nilai filter tidak berubah (mis. klik "Total Aset" saat filter
   * sudah "Semua"). Efek berjalan setelah commit render, jadi tabel sudah
   * menampilkan data terfilter saat digulir.
   */
  useEffect(() => {
    if (tokenScroll === 0) return;
    const el = document.getElementById("bmn-table-target");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [tokenScroll]);

  const stats: Array<{
    label: string;
    value: number;
    icon: typeof Package;
    iconBg: string;
    iconColor: string;
    subText?: string;
  }> = [
    {
      label: "Total Aset",
      value: totalAset,
      icon: Package,
      iconBg: "bg-primary-light dark:bg-orange-500/15",
      iconColor: "text-primary dark:text-orange-400",
    },
    {
      label: "Standby",
      value: hitung("Standby"),
      icon: ShieldCheck,
      iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
      iconColor: "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Sedang Digunakan",
      value: hitung("Sedang digunakan"),
      icon: Users,
      iconBg: "bg-sky-50 dark:bg-sky-500/15",
      iconColor: "text-sky-700 dark:text-sky-400",
    },
    {
      label: "Maintenance",
      value: hitung("Maintenance"),
      icon: Wrench,
      iconBg: "bg-indigo-50 dark:bg-indigo-500/15",
      iconColor: "text-indigo-700 dark:text-indigo-400",
    },
    {
      label: "Rusak Ringan",
      value: hitung("Rusak Ringan"),
      icon: AlertTriangle,
      iconBg: "bg-amber-100 dark:bg-amber-500/15",
      iconColor: "text-amber-700 dark:text-amber-400",
    },
    {
      label: "Rusak Berat",
      value: hitung("Rusak Berat"),
      icon: ShieldAlert,
      iconBg: "bg-rose-100 dark:bg-rose-500/15",
      iconColor: "text-rose-700 dark:text-rose-400",
    },
    ...(isAdminIT
      ? [
          {
            label: "Aset Dihapus",
            value: hitung("Dihapus"),
            subText: "Khusus Admin IT",
            icon: Trash2,
            iconBg: "bg-slate-200/70 dark:bg-slate-700/70",
            iconColor: "text-slate-700 dark:text-slate-300",
          },
        ]
      : []),
  ];

  // Early return setelah semua hooks
  if (loading) {
    return <BmnPageSkeleton />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat master aset dari database"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Master Data BMN</h1>
          <p className="text-sm text-slate-600 mt-1">
            Kelola dan pantau seluruh aset BMN yang dimiliki
          </p>
        </div>
        <Link href="/bmn/tambah">
          <Button>
            <Plus className="h-4 w-4" />
            Tambah Aset
          </Button>
        </Link>
      </div>

      {/* Stats Cards - responsive grid */}
      {/* `grid grid-cols-1` sebagai basis WAJIB: tanpa itu kontainer hanya
          jadi grid pada >= sm, sehingga di mobile ia tetap <div> block dan
          `gap-4` tidak berlaku — kartu saling menempel dan border bawahnya
          tertutup kartu berikutnya (yang punya bg-white). */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((stat) => {
          // Kartu aktif bila filter saat ini = status target kartu.
          // Pemetaan dipakai agar "Sedang Digunakan" (label) cocok dengan
          // "Sedang digunakan" (nilai filter). Kartu "Total Aset" tidak
          // pernah disorot karena "Semua" adalah kondisi default.
          const aktif =
            stat.label !== "Total Aset" &&
            statusFilter === (labelKeStatus[stat.label] ?? "—");
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => klikKartuStat(stat.label)}
              aria-pressed={aktif}
              className={`group relative w-full cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                // z-10 membuat kartu yang disorot/hover menggambar shadow &
                // ring-nya di ATAS kartu tetangga (bg-white tetangga tidak
                // lagi menutupi border bawahnya).
                aktif ? "z-10" : "hover:z-10"
              }`}
            >
              <Card
                className={`h-full w-full p-6 transition-all ${
                  aktif
                    ? "border-primary ring-2 ring-primary shadow-md"
                    : "border-slate-200 group-hover:border-primary/60 group-hover:shadow-md"
                }`}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.iconBg}`} >
                    <stat.icon className={`h-5 w-5 ${stat.iconColor}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold text-slate-800">{stat.value}</p>
                    <p className={`text-sm ${aktif ? "font-semibold text-primary" : "text-slate-600"}`}>
                      {stat.label}
                    </p>
                    {stat.subText && (
                      <p className="mt-0.5 text-[11px] text-rose-600">{stat.subText}</p>
                    )}
                  </div>
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      {/* Search + Filter - flat layout, no card wrapper */}
      <div className="sm:px-2 pt-4 pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-600" />
            <Input
              aria-label="Cari aset BMN berdasarkan nama, kode barang, NUP, atau nomor polisi"
              placeholder="Cari nama, kode barang, NUP, atau nomor polisi..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select
            aria-label="Filter status aset"
            className="sm:w-48"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="Semua">Semua Status</option>
            {STATUS_ASET.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            {isAdminIT && <option value="Dihapus">Dihapus</option>}
          </Select>
          <SortControl
            options={[
              { value: "nama", label: "Nama Aset" },
              { value: "kode", label: "Kode" },
            ]}
            sortBy={sortBy}
            sortDir={sortDir}
            dirLabels={["Descending", "Ascending"]}
            onChange={({ sortBy: s, sortDir: d }) => {
              setSortBy(s);
              setSortDir(d);
            }}
          />
        </div>
      </div>

      {/* Data aset - flat layout, no card wrapper */}
      {/* id dipakai sebagai target scroll saat kartu statistik diklik.
          `scroll-mt-14 md:scroll-mt-16` menyisakan ruang untuk header
          sticky agar judul tabel tidak tertutup saat digulir. */}
      <div
        id="bmn-table-target"
        className="sm:px-2 pt-4 pb-4 border-t sm:border-t-sm sm:border-slate-200 scroll-mt-14 md:scroll-mt-16"
      >
        <ResponsiveTable
          data={paginatedAset}
          getKey={(row) => row.id}
          cardTitle={(row) => row.nama}
          cardSubtitle={(row) => {
            const model = labelModelAset(row);
            const nup = nupTampil(row.nup) ? `NUP ${nupTampil(row.nup)}` : "";
            return [model, row.kode, nup, row.kategori]
              .filter(Boolean)
              .join(" · ");
          }}
          cardBadge={(row) => (
            <Badge variant={STATUS_ASET_VARIANT[statusEfektif(row)]}>
              {statusEfektif(row)}
            </Badge>
          )}
          cardPreviewCount={2}
          detailLabel="Lihat detail aset"
          emptyMessage="Tidak ada aset yang ditemukan"
          fields={[
            {
              key: "nup",
              header: "NUP",
              render: (row) => nupTampil(row.nup),
              cellClassName: "font-mono text-xs text-slate-600",
            },
            {
              key: "nama",
              header: "Nama Aset",
              render: (row) => {
                const model = labelModelAset(row);
                return (
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800">{row.nama}</p>
                    {model && (
                      <p className="truncate text-xs text-slate-600">{model}</p>
                    )}
                  </div>
                );
              },
              cellClassName: "font-medium text-slate-800",
              hideOnCard: true,
            },
            {
              key: "namaReferensi",
              header: "Nama Referensi",
              render: (row) => {
                // Prioritaskan nilai manual dari DB; fallback ke perhitungan
                // otomatis agar data lama tetap punya nama referensi terbaca.
                const referensi =
                  row.namaReferensi || namaReferensiAset(row);
                return (
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-emerald-600">
                      {referensi || "-"}
                    </p>
                  </div>
                );
              },
              hideOnCard: true,
            },
            {
              key: "kategori",
              header: "Kategori",
              render: (row) => row.kategori,
              hideBelowXl: true,
              hideOnCard: true,
            },
            {
              key: "status",
              header: "Status",
              render: (row) => (
                <Badge variant={STATUS_ASET_VARIANT[statusEfektif(row)]}>
                  {statusEfektif(row)}
                </Badge>
              ),
              hideOnCard: true,
            },
            {
              key: "kondisi",
              header: "Kondisi",
              render: (row) => row.kondisi,
            },
            {
              key: "lokasi",
              header: "Lokasi",
              render: (row) => row.lokasi,
            },
            {
              key: "aksi",
              header: "Aksi",
              render: (row) => {
                // Hanya ADMIN_IT dan PENGELOLA_BMN yang boleh hapus aset (selama belum berstatus Dihapus)
                const boleHapus =
                  (ses.role === "ADMIN_IT" || ses.role === "PENGELOLA_BMN") &&
                  row.status !== "Dihapus";
                return (
                  <div className="flex items-center justify-center gap-1">
                    <Link href={`/bmn/${row.id}`} title={`Lihat detail aset ${row.nama}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Lihat detail aset ${row.nama}`} title={`Lihat detail aset ${row.nama}`}>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </Link>
                    <Link href={`/bmn/${row.id}/edit`} title={`Edit data aset ${row.nama}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8" aria-label={`Edit aset ${row.nama}`} title={`Edit data aset ${row.nama}`}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </Link>
                    {boleHapus && (
                      <Button
                        variant="danger"
                        size="icon"
                        className="h-8 w-8"
                        aria-label={`Hapus aset ${row.nama}`}
                        title={`Hapus aset ${row.nama}`}
                        onClick={() => handleHapusAset(row)}
                      >
                        <Trash className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                );
              },
              headClassName: "text-center",
              hideBelowLg: true,
            },
          ]}
        />

        {/* Pagination Controls */}
        {filteredAset.length > 0 && (
          <div className="sm:px-2 pt-4 border-t sm:border-t-sm sm:border-slate-200">
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalItems={pagination.totalItems}
              pageSize={pagination.pageSize}
              startItem={pagination.startItem}
              endItem={pagination.endItem}
              hasPrevious={pagination.hasPrevious}
              hasNext={pagination.hasNext}
              onPageChange={pagination.goToPage}
              onPageSizeChange={pagination.setPageSize}
              pageSizeOptions={[10, 20, 50, 100]}
            />
          </div>
        )}

      {/* ── Modal konfirmasi hapus aset (management Admin IT / BMN) ── */}
      {hapusTarget && (

        <ConfirmDeleteModal

          title="Hapus Aset"

          message="Tindakan ini tidak dapat dibatalkan. Aset beserta data terkait akan dihapus dari database."

          targetLabel={`${hapusTarget.nama} — ${hapusTarget.kode}`}

          isLoading={sedangHapus}

          errorMessage={gagal}

          onDismissError={() => setGagal(null)}

          onConfirm={() => {

            return eksekusiHapusAset().then(() => setHapusTarget(null));

          }}

          onCancel={() => setHapusTarget(null)}

        />

      )}
      </div>
    </div>
  );
}