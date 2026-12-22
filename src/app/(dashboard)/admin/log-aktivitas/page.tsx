"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  ScrollText,
  RotateCcw,
  Calendar,
  Eye,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResponsiveTable } from "@/components/shared/responsive-table";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { useDebounce } from "@/hooks/use-debounce";
import { usePagination } from "@/hooks/use-pagination";
import {
  useSupabaseUsers,
  useActivityLog,
  type UserInfo,
} from "@/components/shared/use-supabase-data";
import {
  kategoriLogOpsi,
  kategoriWarnaDot,
  statusLog,
  statusBadgeVariant,
  kategoriLog,
  labelKategori,
  type LogKategori,
} from "@/components/shared/log-aktivitas";
import { formatTanggalWaktu } from "@/lib/domain-helpers";
import { DataError } from "@/components/shared/data-state";
import { LogAktivitasPageSkeleton } from "@/components/shared/skeletons/log-aktivitas";
import { cn } from "@/lib/utils";

/** Baris log yang sudah diperkaya dengan kategori & status terdeterminasi. */
interface LogEnriched {
  id: string;
  userId?: string;
  aksi: string;
  target: string;
  tanggal: string;
  detail: string;
  kategori: Exclude<LogKategori, "Semua">;
  kategoriLabel: string;
  status: "Berhasil" | "Gagal";
  dotColor: string;
  actor: string;
}

/** Opsi jumlah baris per halaman. */
const PAGE_SIZE_OPTIONS = [10, 25, 50];

export default function LogAktivitasPage() {
  const [muatSemua, setMuatSemua] = useState(false);
  const { data: users, loading: usersLoading } = useSupabaseUsers();
  const { data: logs, loading, error, refetch } = useActivityLog(
    muatSemua ? null : 500
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [kategori, setKategori] = useState<LogKategori>("Semua");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);

  const pagination = usePagination(logs.length, 10);

  // Reset ke halaman 1 setiap kali filter berubah.
  useEffect(() => {
    pagination.goToPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, kategori, tanggalMulai, tanggalAkhir]);

  /** Nama user berdasarkan NIP (user_id log = NIP). */
  const findUser = (nip?: string): UserInfo | undefined => {
    if (!nip) return undefined;
    return users.find((u) => u.nip === nip);
  };

  /** Log diperkaya: kategori, status, warna dot, dan nama aktor. */
  const enriched = useMemo<LogEnriched[]>(
    () =>
      logs.map((log) => {
        const kategori = kategoriLog(log);
        const k = kategori as Exclude<LogKategori, "Semua">;
        const user = findUser(log.userId);
        return {
          id: log.id,
          userId: log.userId,
          aksi: log.aksi,
          target: log.target,
          tanggal: log.tanggal,
          detail: log.detail,
          kategori: k,
          kategoriLabel: labelKategori(k),
          status: statusLog(log.detail),
          dotColor: kategoriWarnaDot[k] ?? "bg-slate-400",
          actor: user?.nama ?? "Sistem",
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [logs, users]
  );

  /** Filter berdasarkan pencarian + kategori + rentang tanggal. */
  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return enriched.filter((log) => {
      const cocokCari = !q
        ? true
        : [log.detail, log.target, log.aksi, log.actor, log.userId ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(q);

      const cocokKategori =
        kategori === "Semua" || kategori === log.kategori;

      const cocokTanggal =
        (!tanggalMulai ||
          new Date(log.tanggal).getTime() >=
            new Date(tanggalMulai + "T00:00:00").getTime()) &&
        (!tanggalAkhir ||
          new Date(log.tanggal).getTime() <=
            new Date(tanggalAkhir + "T23:59:59.999").getTime());

      return cocokCari && cocokKategori && cocokTanggal;
    });
  }, [enriched, debouncedSearch, kategori, tanggalMulai, tanggalAkhir]);

  const paginated = filtered.slice(
    pagination.startIndex,
    pagination.endIndex
  );

  const adaFilterAktif =
    searchQuery !== "" ||
    kategori !== "Semua" ||
    tanggalMulai !== "" ||
    tanggalAkhir !== "";

  const resetFilter = () => {
    setSearchQuery("");
    setKategori("Semua");
    setTanggalMulai("");
    setTanggalAkhir("");
  };

  if (loading || usersLoading) {
    return <LogAktivitasPageSkeleton />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat log aktivitas dari database"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Log Aktivitas</h1>
          <p className="mt-1 text-sm text-slate-500">
            Riwayat audit lengkap seluruh aktivitas pengguna pada sistem
          </p>
        </div>
      </div>

      {/* Indikator pembatasan 500 baris terbaru + tombol Muat Semua Log */}
      {!muatSemua && logs.length >= 500 && (
        <div className="flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Menampilkan <strong>500 log aktivitas terbaru</strong>. Pencarian
            dan filter tanggal belum mencakup log yang lebih lama.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setMuatSemua(true)}
            className="shrink-0 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
          >
            Muat Semua Log
          </Button>
        </div>
      )}

      {/* Search + Filter */}
      <div className="sm:px-2 sm:space-y-3 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              aria-label="Cari log aktivitas berdasarkan nama pengguna, NIP, unit, atau deskripsi"
              placeholder="Cari nama pengguna, NIP, unit, atau deskripsi aktivitas…"
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select
            className="sm:w-52"
            value={kategori}
            onChange={(e) => setKategori(e.target.value as LogKategori)}
            aria-label="Filter kategori modul"
          >
            {kategoriLogOpsi.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>

        {/* Rentang tanggal + reset */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Calendar aria-hidden="true" className="h-4 w-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-600">
              Rentang tanggal: {tanggalMulai || tanggalAkhir ? `${tanggalMulai || "…"} – ${tanggalAkhir || "…"}` : "semua"}
            </span>
            <Input
              type="date"
              className="sm:w-44"
              value={tanggalMulai}
              onChange={(e) => setTanggalMulai(e.target.value)}
              aria-label="Tanggal mulai"
            />
            <span className="text-xs text-slate-600">s.d.</span>
            <Input
              type="date"
              className="sm:w-44"
              value={tanggalAkhir}
              onChange={(e) => setTanggalAkhir(e.target.value)}
              aria-label="Tanggal akhir"
            />
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={resetFilter}
            disabled={!adaFilterAktif}
            className="text-slate-500"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Filter
          </Button>
        </div>
      </div>

      {/* Tabel */}
      <div className="sm:px-2 sm:pt-4 sm:pb-4 border-t sm:border-t-sm sm:border-slate-200">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-primary" />
            <span className="font-medium text-slate-800">
              Riwayat Log Aktivitas
            </span>
          </div>
          <span className="text-xs text-slate-500">
            Menampilkan {filtered.length} dari {logs.length} log
          </span>
        </div>

        <ResponsiveTable
          data={paginated}
          getKey={(row) => row.id}
          cardTitle={(row) => (
            <span className="flex items-center gap-1.5">
              {row.aksi} pada {row.target}
            </span>
          )}
          cardSubtitle={(row) => row.detail}
          cardBadge={(row) => (
            <Badge
              variant={statusBadgeVariant(row.status)}
              className="text-xs"
            >
              {row.status}
            </Badge>
          )}
          cardPreviewCount={2}
          detailLabel="Lihat detail log"
          emptyMessage="Tidak ada log yang cocok dengan filter"
          fields={[
            {
              key: "timestamp",
              header: "Waktu",
              render: (row: LogEnriched) => (
                <span className="whitespace-nowrap text-xs text-slate-600">
                  {formatTanggalWaktu(row.tanggal)}
                </span>
              ),
              cellClassName: "whitespace-nowrap text-xs text-slate-600",
              headClassName: "text-left",
            },
            {
              key: "aksi",
              header: "Aksi",
              render: (row: LogEnriched) => (
                <span className="inline-flex items-center gap-2">
                  <span
                    className={cn("size-2 shrink-0 rounded-full", row.dotColor)}
                  />
                  <span className="text-sm font-medium text-slate-800">
                    {row.aksi}
                  </span>
                </span>
              ),
              hideOnCard: true,
            },
            {
              key: "target",
              header: "Target / Modul",
              render: (row: LogEnriched) => (
                <span className="text-sm text-slate-700">{row.target}</span>
              ),
            },
            {
              key: "kategori",
              header: "Kategori",
              render: (row: LogEnriched) => (
                <Badge variant="outline" className="text-xs">
                  {row.kategoriLabel}
                </Badge>
              ),
            },
            {
              key: "aktor",
              header: "Aktor",
              render: (row: LogEnriched) => (
                <span className="flex items-center gap-1.5 text-sm text-slate-600">
                  <User className="h-3.5 w-3.5 text-slate-400" />
                  {row.actor}
                </span>
              ),
            },
            {
              key: "status",
              header: "Status",
              render: (row: LogEnriched) => (
                <Badge
                  variant={statusBadgeVariant(row.status)}
                  className="text-xs"
                >
                  {row.status}
                </Badge>
              ),
            },
            {
              key: "aksi-link",
              header: "Aksi",
              render: (row: LogEnriched) => (
                <div className="flex items-center justify-end">
                  <Link
                    href={`/admin/log-aktivitas/${row.id}`}
                    aria-label={`Lihat detail log aktivitas ${row.aksi} pada ${row.target}`}
                    title={`Lihat detail log ${row.aksi} — ${row.target}`}
                  >
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              ),
              headClassName: "text-right",
              cellClassName: "text-right",
            },
          ]}
        />

        {/* Pagination */}
        {logs.length > 0 && (
          <div className="mt-4">
            <Pagination
              currentPage={pagination.currentPage}
              totalPages={pagination.totalPages}
              totalItems={filtered.length}
              pageSize={pagination.pageSize}
              startItem={pagination.startItem}
              endItem={pagination.endItem}
              hasPrevious={pagination.hasPrevious}
              hasNext={pagination.hasNext}
              onPageChange={pagination.goToPage}
              onPageSizeChange={pagination.setPageSize}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
            />
          </div>
        )}
      </div>
    </div>
  );
}
