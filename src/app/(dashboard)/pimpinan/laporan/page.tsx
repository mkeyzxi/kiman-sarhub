"use client";

import { useMemo, useState } from "react";
import {
  FileText,
  FileSpreadsheet,
  FileType,
  Table,
  Download,
  Users,
  Ship,
  Truck,
  Activity,
  ShieldCheck,
  Clock,
  Gauge,
  Route,
  BookOpen,
  History,
  BarChart3,
  Timer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  hitungReadinessStats,
  hitungStatusAsetLive,
  formatTanggal,
} from "@/lib/domain-helpers";
import {
  useLogbooks,
  useAsets,
  useSupabaseUsers,
  useActivityLog,
} from "@/components/shared/use-supabase-data";
import { DataError } from "@/components/shared/data-state";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PimpinanLaporanPageSkeleton } from "@/components/shared/skeletons/pimpinan-laporan";

// ─── Komponen ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, iconBg, iconColor }: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center", iconBg)}>
          <Icon className={cn("h-6 w-6", iconColor)} />
        </div>
        <div className="flex-1">
          <p className="text-lg font-bold text-slate-800">{value}</p>
          <p className="text-sm text-slate-500">{label}</p>
        </div>
      </div>
    </Card>
  );
}

function formatKartuTanggal(iso: string): { hari: string; bulanTahun: string } {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return { hari: "-", bulanTahun: iso };
    return {
      hari: String(d.getDate()),
      bulanTahun: d.toLocaleDateString("id-ID", { month: "short", year: "numeric" }),
    };
  }
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return {
    hari: String(d.getDate()),
    bulanTahun: d.toLocaleDateString("id-ID", { month: "short", year: "numeric" }),
  };
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function LaporanPage() {
  const tahunKini = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(String(tahunKini));
  const [tampilkanSemuaLogbook, setTampilkanSemuaLogbook] = useState(false);
  // Data master dari Supabase — tanpa fallback mock.
  const { data: logbookPerjalananList, loading, error, refetch } = useLogbooks();
  const { data: rawAsetList } = useAsets();
  const asetList = useMemo(
    () => rawAsetList.filter((a) => a.status !== "Dihapus"),
    [rawAsetList]
  );
  // Log aktivitas dari database.
  const { data: logAktivitasList } = useActivityLog();
  // Data personel: akun aktif dari tabel `users` Supabase — menggantikan
  // angka hardcode 45 yang tidak terhubung data mana pun.
  const { data: daftarUsers, loading: usersLoading } = useSupabaseUsers();
  // Tahun tersedia secara dinamis (tidak hardcode).
  const tahunOpsi = Array.from({ length: 3 }, (_, i) => String(tahunKini - i));

  // Readiness dihitung dari data aset Supabase (bukan mock statis) dengan
  // status live — "Sedang digunakan" diturunkan dari logbook yang belum
  // kembali, sama seperti dashboard /operator dan /pimpinan.
  const { asetLive, readinessStats } = useMemo(() => {
    const statusLive = hitungStatusAsetLive(asetList, logbookPerjalananList);
    const live = asetList.map((aset) => ({
      ...aset,
      status: statusLive[aset.id] ?? aset.status,
    }));
    return {
      asetLive: live,
      readinessStats: hitungReadinessStats(live),
    };
  }, [asetList, logbookPerjalananList]);

  const personelAktif = useMemo(
    () => (daftarUsers ?? []).filter((u) => u.aktif).length,
    [daftarUsers]
  );

  // Filter logbook sesuai tahun terpilih agar selaras dengan rekap & ekspor.
  const logbookTahun = useMemo(
    () => logbookPerjalananList.filter((l) => l.tanggal.startsWith(selectedYear)),
    [logbookPerjalananList, selectedYear]
  );

  const logbookDitampilkan = useMemo(
    () => (tampilkanSemuaLogbook ? logbookTahun : logbookTahun.slice(0, 10)),
    [logbookTahun, tampilkanSemuaLogbook]
  );

  // Rekap perjalanan diturunkan dari logbook tahun terpilih agar angkanya selalu sinkron.
  const { perjalananAir, perjalananDarat, jamPersonel } = useMemo(() => {
    let air = 0;
    let darat = 0;
    let totalJam = 0;
    for (const l of logbookTahun) {
      if (
        l.kategoriUnit === "Kapal" ||
        l.kategoriUnit === "RIB" ||
        l.kategoriUnit === "RBB"
      ) {
        air += 1;
      } else if (l.kategoriUnit === "Mobil" || l.kategoriUnit === "Motor") {
        darat += 1;
      }
      if (l.jamKembali && l.jamBerangkat) {
        const [jamBerangkat, menitBerangkat] = l.jamBerangkat.split(":").map(Number);
        const [jamKembali, menitKembali] = l.jamKembali.split(":").map(Number);
        const durasiJam =
          (jamKembali * 60 + menitKembali - (jamBerangkat * 60 + menitBerangkat)) / 60;
        totalJam += (durasiJam > 0 ? durasiJam : 0) * l.jumlahPersonel;
      }
    }
    return {
      perjalananAir: air,
      perjalananDarat: darat,
      jamPersonel: Math.round(totalJam),
    };
  }, [logbookTahun]);

  if (loading) {
    return <PimpinanLaporanPageSkeleton />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat data dari database"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Laporan & Analisis</h1>
          <p className="text-sm text-slate-500 mt-1">
            Laporan kesiapan SAR dan rekap logbook perjalanan
          </p>
        </div>
        <div className="relative flex items-center gap-2">
          <Select
            aria-label="Pilih tahun laporan"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setTampilkanSemuaLogbook(false);
            }}
          >
            {tahunOpsi.map((t) => (
              <option key={t} value={t}>Tahun {t}</option>
            ))}
          </Select>
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-offset-2">
              <Download className="h-4 w-4" aria-hidden="true" />
              Export
            </DropdownMenuTrigger>
            <DropdownMenuContent className="absolute right-0 z-50 mt-2 min-w-[10rem] overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
              <DropdownMenuItem
                onSelect={() => {
                  void import("@/lib/export-laporan").then(({ eksporLaporanExcel }) =>
                    eksporLaporanExcel({
                      tahun: selectedYear,
                      readinessStats,
                      asets: asetLive,
                      logbookPerjalanan: logbookPerjalananList,
                      daftarUsers: daftarUsers ?? [],
                      personelAktif,
                    })
                  );
                }}
                className="flex cursor-pointer select-none items-center gap-2 px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 focus:bg-slate-100 focus:outline-none"
              >
                <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                Unduh sebagai Excel (.xlsx)
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  void import("@/lib/export-laporan-pdf").then(({ eksporLaporanPDF }) =>
                    eksporLaporanPDF({
                      tahun: selectedYear,
                      readinessStats,
                      asets: asetLive,
                      logbookPerjalanan: logbookPerjalananList,
                      daftarUsers: daftarUsers ?? [],
                      personelAktif,
                    })
                  );
                }}
                className="flex cursor-pointer select-none items-center gap-2 px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 focus:bg-slate-100 focus:outline-none"
              >
                <FileType className="h-4 w-4 text-rose-600 dark:text-rose-400" aria-hidden="true" />
                Unduh sebagai PDF
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => {
                  void import("@/lib/export-laporan").then(({ eksporLaporanCSV }) =>
                    eksporLaporanCSV({
                      tahun: selectedYear,
                      readinessStats,
                      asets: asetLive,
                      logbookPerjalanan: logbookPerjalananList,
                      daftarUsers: daftarUsers ?? [],
                      personelAktif,
                    })
                  );
                }}
                className="flex cursor-pointer select-none items-center gap-2 px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-100 focus:bg-slate-100 focus:outline-none"
              >
                <Table className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                Unduh sebagai CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Stats Cards — Readiness focused */}
      <div className="sm:grid sm:grid-cols-4 gap-4 grid grid-cols-1 sm:grid-cols-2">
        <StatCard
          label="Readiness Index"
          value={`${readinessStats.readinessIndex}%`}
          icon={Gauge}
          iconBg="bg-primary-light dark:bg-orange-500/15"
          iconColor="text-primary dark:text-orange-400"
        />
        <StatCard
          label="Aset Standby"
          value={`${readinessStats.standby}/${readinessStats.totalAset}`}
          icon={ShieldCheck}
          iconBg="bg-emerald-50 dark:bg-emerald-500/15"
          iconColor="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Total Perjalanan"
          value={logbookTahun.length}
          icon={Route}
          iconBg="bg-blue-50 dark:bg-blue-500/15"
          iconColor="text-blue-700 dark:text-blue-400"
        />
        <StatCard
          label="Personel Aktif"
          value={usersLoading ? "…" : personelAktif}
          icon={Users}
          iconBg="bg-amber-50 dark:bg-amber-500/15"
          iconColor="text-amber-700 dark:text-amber-400"
        />
      </div>

      {/* Logbook Perjalanan — diambil langsung dari tabel logbook_perjalanan */}
      <div className="sm:px-2">
        <div className="sm:flex sm:items-center sm:justify-between sm:mb-3">
          <div className="sm:flex sm:items-center sm:gap-2">
            <BookOpen className="sm:h-5 sm:w-5 sm:text-primary dark:text-orange-400" aria-hidden="true" />
            <h2 className="sm:text-base sm:font-semibold sm:text-slate-800">
              Logbook Perjalanan
            </h2>
          </div>
          <p className="text-xs text-slate-600 sm:mt-0 mt-2">
            {logbookTahun.length} perjalanan tercatat pada tahun {selectedYear}
          </p>
        </div>
        {logbookTahun.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center sm:p-10">
            <FileText className="mx-auto mb-3 h-10 w-10 text-slate-400 dark:text-slate-500" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-600">
              Belum ada logbook perjalanan pada tahun {selectedYear}
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs text-slate-500">
              Riwayat perjalanan akan muncul otomatis dari pencatatan{" "}
              <code className="rounded bg-slate-100 px-1 text-slate-600">
                logbook_perjalanan
              </code>{" "}
              di database.
            </p>
          </div>
        ) : (
          <div className="sm:space-y-3 space-y-2">
            {logbookDitampilkan.map((log) => {
              const tgl = formatKartuTanggal(log.tanggal);
              return (
                <div
                  key={log.id}
                  className="flex items-start gap-4 rounded-lg border border-slate-100 bg-slate-50 p-4"
                >
                  <div className="w-14 shrink-0 text-center">
                    <p className="text-xl font-bold text-slate-800">{tgl.hari}</p>
                    <p className="text-xs text-slate-500">{tgl.bulanTahun}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-800">
                        {log.tujuan || "Perjalanan Armada"}
                      </p>
                      {log.kategoriUnit && (
                        <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                          {log.kategoriUnit}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {log.jenisUnit}
                      {log.rute ? ` · ${log.rute}` : ""}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" />
                        {log.jamBerangkat || "-"} – {log.jamKembali || "Belum kembali"}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <Users className="h-3 w-3" />
                        {log.jumlahPersonel} personel
                        {log.nahkoda ? ` (${log.nahkoda})` : ""}
                      </span>
                    </div>
                    {log.catatan && (
                      <p className="mt-2 truncate text-xs text-slate-600">
                        {log.catatan}
                      </p>
                    )}
                  </div>
                  <Badge
                    variant={log.status === "Selesai" ? "success" : "warning"}
                    className="shrink-0"
                  >
                    {log.status}
                  </Badge>
                </div>
              );
            })}
            {logbookTahun.length > 10 && (
              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setTampilkanSemuaLogbook((prev) => !prev)}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  {tampilkanSemuaLogbook
                    ? "Tampilkan 10 terbaru"
                    : `Lihat semua (${logbookTahun.length} perjalanan)`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Log Aktivitas Terbaru */}
      <div className="sm:px-2">
        <div className="sm:flex sm:items-center sm:gap-2 sm:mb-3">
          <History className="sm:h-5 sm:w-5 sm:text-primary dark:text-orange-400" aria-hidden="true" />
          <h2 className="sm:text-base sm:font-semibold sm:text-slate-800">Log Aktivitas</h2>
        </div>
        {logAktivitasList.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center sm:p-10">
            <History className="mx-auto mb-3 h-10 w-10 text-slate-400 dark:text-slate-500" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-600">
              Belum ada aktivitas tercatat
            </p>
          </div>
        ) : (
          <div className="sm:space-y-2 space-y-1.5">
            {logAktivitasList.slice(0, 10).map((log) => (
              <div key={log.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-primary-light dark:bg-orange-500/15 flex items-center justify-center shrink-0">
                  <Activity className="h-4 w-4 text-primary dark:text-orange-400" aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-800">
                    <span className="font-medium">{log.target}</span>
                    {" "}<span className="text-slate-500">{log.aksi.replace(/_/g, " ").toLowerCase()}</span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">{log.detail}</p>
                  <p className="text-xs text-slate-600 mt-1">{formatTanggal(log.tanggal)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Performa Unit — Dipertahankan */}
      <div className="sm:px-2">
        <div className="sm:flex sm:items-center sm:gap-2 sm:mb-3">
          <BarChart3 className="sm:h-5 sm:w-5 sm:text-primary dark:text-orange-400" aria-hidden="true" />
          <h2 className="sm:text-base sm:font-semibold sm:text-slate-800">Performa Unit</h2>
        </div>
        <div className="sm:space-y-3 space-y-2">
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center">
                  <Ship className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800">Kapal & Perahu Karet</p>
                  <p className="text-xs text-slate-500">Kapal, RIB & RBB</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-slate-800">{perjalananAir}</p>
                <p className="text-xs text-slate-500">perjalanan</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 flex items-center justify-center">
                  <Truck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800">Kendaraan Darat</p>
                  <p className="text-xs text-slate-500">Mobil & Motor</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-slate-800">{perjalananDarat}</p>
                <p className="text-xs text-slate-500">perjalanan</p>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-500/15 flex items-center justify-center">
                  <Timer className="h-5 w-5 text-amber-700 dark:text-amber-400" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-800">Jam Personel</p>
                  <p className="text-xs text-slate-500">Total kumulatif</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-slate-800">{jamPersonel}</p>
                <p className="text-xs text-slate-500">jam operasi</p>
              </div>
            </div>
          </div>
      </div>
    </div>
  );
}