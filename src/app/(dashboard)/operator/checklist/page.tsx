"use client";

import { useCallback, useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ClipboardCheck,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Plus,
  Search,
  Eye,
  Ship,
  Package,
  Car,
  Bike,
  PencilLine,
  Wrench,
  Loader2,
  Clock,
  FileText,
  RefreshCw,
  PenLine,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ResponsiveTable } from "@/components/shared/responsive-table";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import { Input, Select } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SortControl } from "@/components/ui/sort-control";
import { useDebounce } from "@/hooks/use-debounce";
import { usePagination } from "@/hooks/use-pagination";
import {
  checklistTemplates,
  countItemKritis,
  getUserById,
  labelModelAset,
  type ChecklistHarian,
} from "@/components/shared/mock-data";
import {
  beritaAcaraByChecklist,
  useBeritaAcara,
} from "@/components/shared/berita-acara-store";
import { cn } from "@/lib/utils";
import { useSesiUser } from "@/components/shared/use-session";
import { useChecklistsCombined, hapusChecklist } from "@/components/shared/checklist-store";
import { DataError } from "@/components/shared/data-state";
import {
  ChecklistPageSkeleton,
} from "@/components/shared/skeletons/operator-checklist";
import { KartuPJSkeleton } from "./checklist-pj-skeleton";
import {
  useAsets,
  useKartuPenanggungJawab,
  labelTahap,
  type KartuPJ,
} from "@/components/shared/use-supabase-data";

// ─── Kartu Penanggung Jawab (monitor alur kerusakan) ─────────────────────────
function KartuPJItem({ card }: { card: KartuPJ }) {
  const warnaBadge: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700 dark:bg-slate-700/80 dark:text-slate-200",
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
    emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  };
  const inisial = card.nama
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();

  // Tahap alur: 0→4, 5 dot (0 = titik abu).
  const totalTahap = 5;
  const tercapai = card.tahap; // 0..4 — "tahap berjalan / selesai"
  const tiketHref = card.tiket ? `/bmn/maintenance/${card.tiket.id}` : null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm transition-colors dark:border-slate-700 dark:bg-slate-800">
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary dark:bg-orange-500/15 dark:text-orange-400">
            {inisial || "?"}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-800 dark:text-slate-100">
            {card.nama}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            NIP {card.nip}
          </p>
        </div>
        <span
          className={cn(
            "whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-medium",
            warnaBadge[card.warnaTahap]
          )}
        >
          {card.labelTahap}
        </span>
      </div>

      {/* Aset yang dimonitor */}
      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 p-2 dark:border-slate-700/70 dark:bg-slate-900/60">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400">
            {card.aset.kode}
          </span>
          <span
            className="truncate text-sm font-medium text-slate-700 dark:text-slate-200"
            title={card.aset.nama}
          >
            {card.aset.nama}
          </span>
          {labelModelAset(card.aset) && (
            <span className="hidden truncate text-xs text-slate-500 sm:inline dark:text-slate-400">
              · {labelModelAset(card.aset)}
            </span>
          )}
        </div>
        <Badge
          variant={
            card.aset.status === "Rusak Ringan"
              ? "warning"
              : card.aset.status === "Rusak Berat"
                ? "danger"
                : "outline"
          }
          className="shrink-0 text-[10px]"
        >
          {card.aset.status}
        </Badge>
      </div>

      {/* Progress 5 step */}
      <div className="mt-2.5 flex items-center gap-1.5">
        {Array.from({ length: totalTahap }).map((_, i) => (
          <div
            key={i}
            title={labelTahap[i]}
            className={cn(
              "h-1.5 flex-1 rounded-full",
              i <= tercapai
                ? card.warnaTahap === "emerald"
                  ? "bg-emerald-500 dark:bg-emerald-400"
                  : card.warnaTahap === "amber"
                    ? "bg-amber-500 dark:bg-amber-400"
                    : card.warnaTahap === "slate"
                      ? "bg-slate-400 dark:bg-slate-500"
                      : "bg-blue-500 dark:bg-blue-400"
                : "bg-slate-200 dark:bg-slate-700"
            )}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-slate-500 dark:text-slate-400">
        <span>Laporan</span>
        <span>Perbaikan</span>
      </div>

      {/* Tiket terkait */}
      {tiketHref && (
        <Link
          href={tiketHref}
          className="mt-2.5 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 p-2 transition-colors hover:border-primary/50 dark:border-slate-700 dark:bg-slate-900/50 dark:hover:border-orange-400/60"
        >
          <div className="flex min-w-0 items-center gap-2">
            <Wrench className="h-3.5 w-3.5 shrink-0 text-primary dark:text-orange-400" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                {card.tiket?.judul}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Tiket {card.tiket?.id}
              </p>
            </div>
          </div>
          <Badge
            variant={
              card.tiket?.status === "Selesai"
                ? "success"
                : card.tiket?.status === "Diproses"
                  ? "warning"
                  : "outline"
            }
            className="shrink-0 text-[10px]"
          >
            {card.tiket?.status}
          </Badge>
        </Link>
      )}

      {/* Status akhir */}
      <div className="mt-2.5 flex items-center gap-2 text-xs">
        {card.perbaikanSelesai ? (
          <>
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <span className="text-emerald-700 dark:text-emerald-300">
              Perbaikan selesai — siap operasional
            </span>
          </>
        ) : card.tiket ? (
          <>
            <Loader2 className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span className="text-amber-700 dark:text-amber-300">
              Perbaikan {card.tiket.status.toLowerCase()}
            </span>
          </>
        ) : (
          <>
            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
            <span className="text-slate-600 dark:text-slate-400">
              Menunggu tindak lanjut alur
            </span>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Data Checklist Perawatan ────────────────────────────────────────────────
// ─── Komponen ────────────────────────────────────────────────────────────────

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function ChecklistPerawatanPage() {
  const ses = useSesiUser();
  const bolehBuatChecklist =
    ses.role === "OPERATOR_LAPANGAN" || ses.role === "AKUNTOR";
  /** Hak kelola (hapus) checklist — khusus Admin IT. */
  const bisaKelola = ses.role === "ADMIN_IT";
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [jenisFilter, setJenisFilter] = useState("Semua");
  const [sortBy, setSortBy] = useState("tanggal");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  /** Token pemicu scroll ke tabel setelah kartu statistik diklik. */
  const [tokenScroll, setTokenScroll] = useState(0);
  /**
   * Mode tampilan (khusus user yang menjadi PJ aset):
   * - "pj" = Fokus PJ Saya (hanya kendaraan PJ & checklist milik user)
   * - "semua" = Lihat Semua (seluruh armada, seluruh kartu alur, & seluruh checklist)
   */
  const [mode, setMode] = useState<"pj" | "semua">("pj");

  // Modal konfirmasi hapus + state proses (untuk mencegah klik dobel).
  const [hapusTarget, setHapusTarget] = useState<ChecklistHarian | null>(null);
  const [sedangMenghapus, setSedangMenghapus] = useState(false);
  const [pesanGagalHapus, setPesanGagalHapus] = useState<string | null>(null);
  const [pesanBerhasilHapus, setPesanBerhasilHapus] = useState<string | null>(null);

  // Debounce search query untuk performa yang lebih baik
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Data checklist: Supabase + tulisan sesi ini (in-memory), digabung.
  const { data: checklistHarianList, loading, error, refetch } =
    useChecklistsCombined();
  // Master aset — sumber "Nama Referensi" untuk tiap unit checklist.
  const asetRef = useAsets();
  // Kartu monitor alur kerusakan per penanggung jawab (independen dari gate
  // loading checklist supaya tetap tampil saat data checklist sudah siap).
  const carduPJ = useKartuPenanggungJawab();

  /**
   * Kartu alur milik user yang sedang login — hook `useKartuPenanggungJawab`
   * mengambil data SEMUA penanggung jawab (dipakai juga halaman lain), jadi
   * di halaman operator disaring: hanya kartu dengan NIP = NIP user login.
   * Tanpa filter ini, operator melihat alur kerusakan operator lain
   * (mis. Adriansyah melihat kartu atas nama Fajar Farial).
   */
  const kartuSaya = useMemo(
    () =>
      carduPJ.data.filter((card) => card.nip === ses.nip),
    [carduPJ.data, ses.nip]
  );

  /** Apakah user login adalah PJ aset (milik kendaraan yang diwaspennya) */
  const userAdalahPJ = useMemo(() => {
    if (ses.role === "ADMIN_IT" || ses.role === "PENGELOLA_BMN") return false;
    return asetRef.data.some((a) => a.penanggungJawab === ses.nip);
  }, [asetRef.data, ses.nip, ses.role]);

  /**
   * Peta asetId → Penanggung Jawab (NIP) — dipakai menentukan apakah user
   * login adalah PJ aset pada baris checklist ini (bisa validasi/edit).
   */
  const pjAsetByRow = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of asetRef.data) {
      if (a.penanggungJawab) map.set(a.id, a.penanggungJawab);
    }
    return map;
  }, [asetRef.data]);

  /**
   * Peta pencari "Nama Referensi" sebuah unit checklist:
   * - pakai `asetId` bila terisi (andal),
   * - fallback: cocokkan nama resmi aset (`aset.nama`) dengan field `unit`.
   */
  const referensiByUnit = useMemo(() => {
    const map = new Map<string, string>();
    for (const a of asetRef.data) {
      const ref = (a.namaReferensi ?? "").trim();
      if (!ref || ref === a.nama) continue;
      map.set(`id:${a.id}`, ref);
      map.set(`nama:${a.nama}`, ref);
    }
    return map;
  }, [asetRef.data]);

  /** Nama referensi untuk satu baris checklist — "-" bila tidak ditemukan. */
  const referensiUntuk = useCallback(
    (row: { asetId?: string; unit: string }): string =>
      (row.asetId ? referensiByUnit.get(`id:${row.asetId}`) : undefined) ??
      referensiByUnit.get(`nama:${row.unit}`) ??
      "-",
    [referensiByUnit]
  );

  // Berlangganan store berita acara: memicu hidrasi Supabase sekali per sesi
  // dan re-render setelah data database masuk — status draft selalu segar
  // tanpa useEffect + setState (pemicu "Maximum update depth exceeded").
  useBeritaAcara();

  // ── Helper: info kerusakan & status berita acara per baris checklist ─────
  /**
   * Hitung jumlah item rusak (Rusak Ringan + Rusak Berat) pada satu checklist.
   */
  const hitungRusak = useCallback(
    (row: ChecklistHarian): number =>
      row.items.filter(
        (i) => i.kondisi === "Rusak Ringan" || i.kondisi === "Rusak Berat"
      ).length,
    []
  );

  /**
   * Status berita acara terkait satu checklist:
   * - `null` = belum ada BA
   * - "Draf" = BA dibuat tapi belum diserahkan ke BMN
   * - lain  = BA sudah di proses BMN (Diserahkan/Diproses/Disetujui/Ditolak)
   */
  const baStatus = useCallback(
    (row: ChecklistHarian): string | null => {
      const ba = beritaAcaraByChecklist(row.id);
      return ba ? ba.status : null;
    },
    []
  );

  /**
   * Checklist "Perlu Tindakan": status Lengkap, ada item rusak, dan
   * berita acaranya belum diserahkan ke BMN (belum ada / masih Draf).
   */
  const perluTindakan = useCallback(
    (row: ChecklistHarian): boolean => {
      if (row.status !== "Lengkap") return false;
      if (hitungRusak(row) === 0) return false;
      const status = baStatus(row);
      return status === null || status === "Draf";
    },
    [hitungRusak, baStatus]
  );

  /**
   * Mode efektif: user bukan PJ (operator umum, akuntor, Admin IT, Pengelola BMN)
   * otomatis melihat seluruh data ("semua"); hanya PJ yang bisa toggle
   * antara fokus PJ atau memantau seluruh kendaraan.
   */
  const modeAktif: "pj" | "semua" = userAdalahPJ ? mode : "semua";

  // Filter dengan debounced search - hitung sebelum early return
  const filteredChecklist = useMemo(() => {
    let checklistFiltered = checklistHarianList.filter((item) => {
      const q = debouncedSearch.toLowerCase().trim();
      
      // Pencarian: Unit, Nama Pemeriksa, atau Nama Referensi Unit
      const matchSearch =
        q === "" ||
        item.unit.toLowerCase().includes(q) ||
        item.pemeriksa.toLowerCase().includes(q) ||
        (referensiUntuk(item) !== "-" && referensiUntuk(item).toLowerCase().includes(q));
      
      const matchStatus =
        statusFilter === "Semua" ||
        item.status === statusFilter ||
        (statusFilter === "Perlu Tindakan" && perluTindakan(item));
      
      const matchJenis =
        jenisFilter === "Semua" || item.jenisUnit === jenisFilter;
      
      return matchSearch && matchStatus && matchJenis;
    });
    
    // Mode "pj": saring hanya milik PJ (pemeriksaId user atau aset PJ user).
    // Mode "semua": tampilkan seluruh checklist kendaraan tanpa pembatasan PJ.
    if (modeAktif === "pj") {
      checklistFiltered = checklistFiltered.filter((row) => {
        const isPemeriksa = row.pemeriksaId === ses.nip;
        const asetPJ = row.asetId ? pjAsetByRow.get(row.asetId) === ses.nip : false;
        return isPemeriksa || asetPJ;
      });
    }
    
    return checklistFiltered;
  }, [checklistHarianList, debouncedSearch, statusFilter, jenisFilter, modeAktif, referensiUntuk, perluTindakan, pjAsetByRow, ses.nip]);

  // Urutkan data checklist TERFILTER: terbaru (desc) atau terlama (asc) berdasarkan tanggal
  const sortedChecklist = useMemo(() => {
    return [...filteredChecklist].sort((a, b) => {
      if (sortBy === "tanggal") {
        const aTgl = new Date(a.tanggal).getTime();
        const bTgl = new Date(b.tanggal).getTime();
        // desc = terbaru pertama (descending = tinggi timestamp dulu), asc = terlama pertama (ascending = rendah timestamp dulu)
        return sortDir === "desc" ? bTgl - aTgl : aTgl - bTgl;
      }
      // Fallback: sort by unit alphabetically
      const aUnit = a.unit.toLowerCase();
      const bUnit = b.unit.toLowerCase();
      return sortDir === "desc" ? bUnit.localeCompare(aUnit) : aUnit.localeCompare(bUnit);
    });
  }, [filteredChecklist, sortBy, sortDir]);

  // Pagination - HARUS dipanggil sebelum conditional return
  // Menggunakan jumlah item TERFILTER agar pagination selalu sinkron dengan hasil filter
  const pagination = usePagination(sortedChecklist.length, 20);
  const paginatedChecklist = useMemo(() => {
    return sortedChecklist.slice(pagination.startIndex, pagination.endIndex);
  }, [sortedChecklist, pagination.startIndex, pagination.endIndex]);

  // Jika filter atau mode berubah, reset ke halaman pertama agar hasil langsung terlihat
  useEffect(() => {
    pagination.goToPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, statusFilter, jenisFilter, mode]);

  /**
   * Draft milik user yang sedang login — dihitung langsung saat render
   * (bukan useEffect + setState) supaya tidak memicu loop render.
   * Draft sifatnya PER PENGGUNA: hanya checklist yang menjadi tanggung jawab
   * user (pemeriksaId = NIP user login) yang dipertimbangkan, sehingga draft
   * operator lain tidak ikut tampil.
   *
   * Prioritas alur "Lanjutkan Draft":
   *  1) Checklist berstatus "Belum Lengkap" → lanjutkan isian checklist dulu
   *     (link ke halaman detail checklist). Berita acara baru sah dibuat
   *     setelah checklist lengkap, jadi jangan langsung arahkan ke BA.
   *  2) Checklist sudah Lengkap tapi punya Berita Acara draft → lanjutkan
   *     pengisian Berita Acara (link ke halaman berita-acara).
   * Fallback: jika sesi belum siap atau data belum datang, tampilkan null
   * agar button "Lanjutkan Draft" tidak muncul sewaktu-waktu.
   */
  let checklistDraf: {
    id: string;
    nama: string;
    /** true = lanjutkan isian checklist, false = lanjutkan berita-acara */
    tipeDraft: "checklist" | "berita-acara";
  } | null = null;
  // Hanya hitung draft jika user sudah login DAN daftar checklist sudah muncul
  if (ses.id && checklistHarianList.length > 0) {
    for (const ck of checklistHarianList) {
      // cek pemeriksaId (NIP operator yang buat checklist) harus sama dengan user login
      if (ck.pemeriksaId !== ses.id) continue;
      if (ck.status === "Belum Lengkap") {
        checklistDraf = { id: ck.id, nama: ck.unit, tipeDraft: "checklist" };
        break;
      }
    }
    // 2) Checklist sudah lengkap tapi masih ada draft berita acara
    if (!checklistDraf) {
      for (const ck of checklistHarianList) {
        if (ck.pemeriksaId !== ses.id) continue;
        if (ck.status !== "Lengkap") continue;
        const ba = beritaAcaraByChecklist(ck.id);
        if (ba && ba.status === "Draf") {
          checklistDraf = { id: ck.id, nama: ck.unit, tipeDraft: "berita-acara" };
          break;
        }
      }
    }
  }

  // ── Management Admin IT: hapus checklist ──────────────────────────────────
  /**
   * Eksekusi penghapusan checklist: hapus dari in-memory + Supabase (RLS
   * memastikan hanya Admin IT yang bisa), lalu segarkan daftar agar
   * statistik & tabel langsung mengikuti.
   */
  const eksekusiHapus = async () => {
    if (!hapusTarget) return;
    setSedangMenghapus(true);
    setPesanGagalHapus(null);
    try {
      const ok = await hapusChecklist(hapusTarget.id);
      if (!ok) {
        setPesanGagalHapus(
          "Penghapusan ditolak database (RLS). Pastikan Anda login sebagai Admin IT."
        );
        return;
      }
      setPesanBerhasilHapus(
        `Checklist "${hapusTarget.unit}" (${hapusTarget.tanggal}) berhasil dihapus.`
      );
      setHapusTarget(null);
      // Segarkan data Supabase agar statistik + tabel langsung terupdate.
      refetch();
    } catch (err) {
      setPesanGagalHapus(
        err instanceof Error ? err.message : "Gagal menghapus checklist."
      );
    } finally {
      setSedangMenghapus(false);
    }
  };

  /**
   * Klik kartu statistik → filter status tabel + scroll ke hasil.
   * Toggle: klik kartu yang sedang aktif → kembali ke "Semua".
   */
  const labelKeStatus: Record<string, string> = {
    "Total Checklist": "Semua",
    "Lengkap": "Lengkap",
    "Belum Lengkap": "Belum Lengkap",
    "Perlu Tindakan": "Perlu Tindakan",
  };

  const klikKartuStat = (label: string) => {
    const statusTarget = labelKeStatus[label] ?? "Semua";
    if (statusFilter === statusTarget) {
      setStatusFilter("Semua");
    } else {
      setStatusFilter(statusTarget);
    }
    // Kembali ke halaman pertama supaya hasil filter langsung terlihat.
    pagination.goToPage(1);
    setTokenScroll((t) => t + 1);
  };

  /**
   * Scroll ke tabel checklist setelah kartu statistik diklik.
   * Token (angka) alih-alih boolean — scroll tetap jalan walau filter
   * tidak berubah (mis. klik "Total Checklist" saat sudah "Semua").
   */
  useEffect(() => {
    if (tokenScroll === 0) return;
    const el = document.getElementById("checklist-table-target");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [tokenScroll]);

  // Early return SETELAH semua hooks dipanggil
  if (loading) {
    return <ChecklistPageSkeleton />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat checklist dari database"
      />
    );
  }

  // Filter checklist berdasarkan mode tampil untuk statistik
  // - "pj": hanya data milik PJ user
  // - "semua": tampilkan seluruh checklist kendaraan secara lengkap
  const checklistModeFilter =
    modeAktif === "pj"
      ? checklistHarianList.filter((row) => {
          const isPemeriksa = row.pemeriksaId === ses.nip;
          const asetPJ = row.asetId ? pjAsetByRow.get(row.asetId) === ses.nip : false;
          return isPemeriksa || asetPJ;
        })
      : checklistHarianList;

  const gantiMode = (nextMode: "pj" | "semua") => {
    setMode(nextMode);
    pagination.goToPage(1);
  };

  const totalChecklist = checklistModeFilter.length;
  const checklistLengkap = checklistModeFilter.filter((c) => c.status === "Lengkap").length;
  const checklistBelumLengkap = checklistModeFilter.filter((c) => c.status === "Belum Lengkap").length;
  const checklistPerluTindakan = checklistModeFilter.filter((c) => perluTindakan(c)).length;
  // "Minggu ini" dihitung nyata dari database: sejak Senin pekan berjalan.
  const sekarang = new Date();
  const geserKeSenin = (sekarang.getDay() + 6) % 7; // Senin = 0 … Minggu = 6
  const hariSenin = new Date(sekarang);
  hariSenin.setDate(hariSenin.getDate() - geserKeSenin);
  const awalMinggu = hariSenin.toISOString().slice(0, 10);
  const checklistMingguIni = checklistModeFilter.filter(
    (c) => c.tanggal && c.tanggal >= awalMinggu
  ).length;

  return (
    <div className="sm:space-y-4 sm:mb-6 space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Checklist Perawatan</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Pemeriksaan harian dan perawatan unit SAR
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Toggle Fokus PJ vs Lihat Semua — khusus user PJ */}
          {userAdalahPJ && (
            <div
              role="group"
              aria-label="Mode tampilan kendaraan"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800"
            >
              <Button
                variant={modeAktif === "pj" ? "primary" : "ghost"}
                size="sm"
                onClick={() => gantiMode("pj")}
                className="h-7 px-2.5 text-xs"
                aria-pressed={modeAktif === "pj"}
                title="Fokus ke kendaraan yang Anda tanggung jawabkan"
              >
                Fokus PJ Saya
              </Button>
              <Button
                variant={modeAktif === "semua" ? "primary" : "ghost"}
                size="sm"
                onClick={() => gantiMode("semua")}
                className="h-7 px-2.5 text-xs"
                aria-pressed={modeAktif === "semua"}
                title="Lihat seluruh checklist & kartu pemantauan semua kendaraan"
              >
                Lihat Semua
              </Button>
            </div>
          )}

          {bolehBuatChecklist ? (
            <>
              <Link href="/operator/checklist/buat">
                <Button>
                  <Plus className="h-4 w-4" />
                  Buat Checklist
                </Button>
              </Link>
              {checklistDraf && (
                <Link
                  href={checklistDraf.tipeDraft === "checklist"
                    ? `/operator/checklist/buat?draft=${checklistDraf.id}`
                    : `/operator/checklist/${checklistDraf.id}/berita-acara`}
                >
                  <Button variant="secondary" className="ml-2">
                    {checklistDraf.tipeDraft === "checklist" ? (
                      <PencilLine className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                    {checklistDraf.tipeDraft === "checklist"
                      ? "Lanjutkan Pengisian Checklist"
                      : "Lanjutkan Draft Berita Acara"}
                  </Button>
                </Link>
              )}
              {!checklistDraf && (
                <Badge variant="outline" className="ml-2 self-start text-sm">
                  Belum ada draft
                </Badge>
              )}
            </>
          ) : (
            <Badge variant="outline" className="self-start">
              Pengisian hanya oleh operator lapangan & akun kantor
            </Badge>
          )}
        </div>
      </div>

      {/* Toast hasil hapus / gagal */}
      {pesanBerhasilHapus && (
        <div
          role="status"
          className="sm:rounded-lg sm:border sm:border-emerald-200 sm:bg-emerald-50 p-3 text-sm font-medium text-emerald-700"
        >
          <p>{pesanBerhasilHapus}</p>
          <button
            type="button"
            onClick={() => setPesanBerhasilHapus(null)}
            className="sm:text-emerald-600 hover:text-emerald-800 sm:ml-3"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>
      )}
      {pesanGagalHapus && (
        <div
          role="alert"
          className="sm:rounded-lg sm:border sm:border-red-200 sm:bg-red-50 p-3 text-sm font-medium text-red-700"
        >
          <p>{pesanGagalHapus}</p>
          <button
            type="button"
            onClick={() => setPesanGagalHapus(null)}
            className="sm:text-red-600 hover:text-red-800 sm:ml-3"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>
      )}

      {/* Stats Cards — klik = filter tabel + scroll ke hasil */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {([
          {
            label: "Total Checklist",
            value: totalChecklist,
            icon: ClipboardCheck,
            iconBg: "bg-primary-light dark:bg-orange-500/15",
            iconColor: "text-primary dark:text-orange-400",
            subText: `${checklistMingguIni} minggu ini`,
          },
          {
            label: "Lengkap",
            value: checklistLengkap,
            icon: CheckCircle2,
            iconBg: "bg-emerald-50 dark:bg-emerald-500/15",
            iconColor: "text-emerald-700 dark:text-emerald-400",
            subText: undefined,
          },
          {
            label: "Belum Lengkap",
            value: checklistBelumLengkap,
            icon: AlertTriangle,
            iconBg: "bg-amber-50 dark:bg-amber-500/15",
            iconColor: "text-amber-700 dark:text-amber-400",
            subText: undefined,
          },
          {
            label: "Perlu Tindakan",
            value: checklistPerluTindakan,
            icon: ShieldAlert,
            iconBg: "bg-rose-50 dark:bg-rose-500/15",
            iconColor: "text-rose-700 dark:text-rose-400",
            subText: "Rusak, BA belum dibuat",
          },
        ] as {
          label: string;
          value: number;
          icon: React.ElementType;
          iconBg: string;
          iconColor: string;
          subText?: string;
        }[]).map((stat) => {
          const aktif =
            stat.label !== "Total Checklist" &&
            statusFilter === (labelKeStatus[stat.label] ?? "—");
          return (
            <button
              key={stat.label}
              type="button"
              onClick={() => klikKartuStat(stat.label)}
              aria-pressed={aktif}
              className={`group relative w-full cursor-pointer rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                aktif ? "z-10" : "hover:z-10"
              }`}
            >
              <Card
                className={`h-full w-full p-4 sm:p-4 transition-all ${
                  aktif
                    ? "border-primary ring-2 ring-primary shadow-md"
                    : "border-slate-200 group-hover:border-primary/60 group-hover:shadow-md"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center ${stat.iconBg}`}
                  >
                    <stat.icon className={`h-4.5 w-4.5 sm:h-5 sm:w-5 ${stat.iconColor}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold text-slate-800">{stat.value}</p>
                    <p
                      className={`text-xs sm:text-sm ${
                        aktif ? "font-semibold text-primary" : "text-slate-500 sm:text-slate-600"
                      }`}
                    >
                      {stat.label}
                    </p>
                    {stat.subText && (
                      <p className="text-[11px] text-slate-400">{stat.subText}</p>
                    )}
                  </div>
                </div>
              </Card>
            </button>
          );
        })}
      </div>

      {/* Kartu monitor alur kerusakan — berdasarkan mode tampil */}
      <div className="sm:space-y-3 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="sm:text-sm font-semibold text-slate-800">
            Monitor Alur Kerusakan Kendaraan
          </h2>
          <div className="flex items-center gap-2">
            {modeAktif === "pj" ? (
              // Mode PJ: tampilkan hanya kartu milik user login
              kartuSaya.length > 0 ? (
                <Badge variant="outline" className="text-xs">
                  {kartuSaya.length} alur milik Anda terpantau
                </Badge>
              ) : (
                <Badge variant="outline" className="text-xs text-slate-500">
                  Tidak ada alur kerusakan untuk ditampilkan
                </Badge>
              )
            ) : (
              // Mode Semua: tampilkan seluruh kartu PJ dari database
              <Badge variant="outline" className="text-xs">
                {carduPJ.data.length} total alur terpantau
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => carduPJ.refetchKartu()}
              disabled={carduPJ.loading}
              className="h-8 px-2 text-xs sm:h-6 sm:px-2"
            >
              <RefreshCw className={cn("mr-1 h-3 w-2.5", carduPJ.loading && "animate-spin")} />
              Muat ulang
            </Button>
          </div>
        </div>

        {carduPJ.loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <KartuPJSkeleton />
            <KartuPJSkeleton />
          </div>
        ) : carduPJ.error ? (
          <DataError
            error={carduPJ.error}
            onRetry={carduPJ.refetch}
            label="Gagal memuat status penanggung jawab dari database"
          />
        ) : modeAktif === "pj" ? (
          // Mode PJ: hanya kartu milik user
          kartuSaya.length === 0 ? (
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <p className="text-sm text-slate-500">
                Belum ada alur kerusakan atas nama Anda — semua aset yang Anda
                tanggung jawabkan dalam kondisi siap operasional.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {kartuSaya.map((card) => (
                <KartuPJItem key={card.nip} card={card} />
              ))}
            </div>
          )
        ) : carduPJ.data.length === 0 ? (
          <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
            <p className="text-sm text-slate-500">
              Belum ada alur kerusakan kendaraan yang tercatat saat ini — semua armada dalam kondisi siap operasional.
            </p>
          </div>
        ) : (
          // Mode Semua: tampilkan seluruh carduPJ.data untuk semua kendaraan/PJ
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {carduPJ.data.map((card) => (
              <KartuPJItem key={card.nip} card={card} />
            ))}
          </div>
        )}
      </div>

      {/* Search + Filter */}
      <div className="sm:px-2 pt-2 pb-3 border-t sm:border-t-sm sm:border-slate-200">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <Input
              aria-label="Cari checklist berdasarkan nama unit atau pemeriksa"
              placeholder="Cari unit atau pemeriksa..."
              className="pl-7"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select
            aria-label="Filter jenis armada checklist"
            className="sm:w-40"
            value={jenisFilter}
            onChange={(e) => setJenisFilter(e.target.value)}
          >
            <option value="Semua">Semua Jenis</option>
            <option value="Kapal">Kapal</option>
            <option value="Perahu">Perahu (RIB)</option>
            <option value="Mobil">Mobil</option>
            <option value="Motor">Motor</option>
          </Select>
          <Select
            aria-label="Filter status kelengkapan checklist"
            className="sm:w-40"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="Semua">Semua Status</option>
            <option value="Lengkap">Lengkap</option>
            <option value="Belum Lengkap">Belum Lengkap</option>
            <option value="Perlu Tindakan">Perlu Tindakan</option>
          </Select>
          <SortControl
            options={[
              { value: "tanggal", label: "Tanggal" },
              { value: "unit", label: "Unit" },
            ]}
            sortBy={sortBy}
            sortDir={sortDir}
            onChange={({ sortBy: s, sortDir: d }) => {
              setSortBy(s);
              setSortDir(d);
            }}
          />
        </div>
      </div>

      {/* Tabel Checklist - flat layout */}
      {/* id dipakai sebagai target scroll saat kartu statistik diklik.
          `scroll-mt-14 md:scroll-mt-16` menyisakan ruang untuk header
          sticky agar judul tabel tidak tertutup saat digulir. */}
      <div
        id="checklist-table-target"
        className="sm:px-2 scroll-mt-14 md:scroll-mt-16"
      >
        <ResponsiveTable
          data={paginatedChecklist}
          getKey={(row) => row.id}
          cardTitle={(row) => (
            <span className="block">
              {row.unit}
              {referensiUntuk(row) !== "-" && (
                <span className="mt-0.5 block text-xs font-normal text-slate-400">
                  {referensiUntuk(row)}
                </span>
              )}
            </span>
          )}
          cardSubtitle={(row) => row.tanggal}
          cardBadge={(row) => {
            const nRusak = hitungRusak(row);
            const status = baStatus(row);
            // Tandai checklist yang perlu tindakan: lengkap + rusak + BA belum
            // diserahkan (belum ada / masih Draf).
            if (row.status === "Lengkap" && nRusak > 0 && (status === null || status === "Draf")) {
              return (
                <div className="flex flex-col gap-0.5">
                  <Badge variant="success" className="text-xs">Lengkap</Badge>
                  <Badge variant="danger" className="text-[10px]">
                    Perlu Tindakan
                  </Badge>
                </div>
              );
            }
            return (
              <Badge variant={row.status === "Lengkap" ? "success" : "warning"}>
                {row.status}
              </Badge>
            );
          }}
          cardPreviewCount={2}
          detailLabel="Lihat detail checklist"
          emptyMessage="Tidak ada checklist yang ditemukan"
          fields={[
            {
              key: "unit",
              header: "Unit",
              render: (row) => (
                <div className="flex items-center gap-2">
                  {row.jenisUnit === "Kapal" && <Ship className="h-3 w-3 text-blue-500" />}
                  {row.jenisUnit === "Mobil" && <Car className="h-3 w-3 text-emerald-500" />}
                  {row.jenisUnit === "Motor" && <Bike className="h-3 w-3 text-orange-500" />}
                  {row.jenisUnit === "Perahu" && <Package className="h-3 w-3 text-amber-500" />}
                  <span className="font-medium text-slate-800">{row.unit}</span>
                </div>
              ),
              hideOnCard: true,
            },
            {
              key: "namaReferensi",
              header: "Nama Referensi",
              render: (row) => {
                const ref = referensiUntuk(row);
                return (
                  <span className={cn("whitespace-nowrap", ref === "-" ? "text-slate-300" : "text-slate-700")}>
                    {ref}
                  </span>
                );
              },
              hideOnCard: true,
            },
            {
              key: "jenisUnit",
              header: "Jenis",
              render: (row) => (
                <Badge variant="outline" className="text-xs">
                  {row.jenisUnit}
                </Badge>
              ),
              hideBelowXl: true,
              hideOnCard: true,
            },
            {
              key: "pemeriksa",
              header: "Pemeriksa",
              render: (row) => (
                <div className="flex flex-col gap-1">
                  <span className="text-slate-700">
                    {getUserById(row.pemeriksa)?.nama ?? row.pemeriksa}
                  </span>
                  {row.asetId && pjAsetByRow.get(row.asetId) === ses.nip && row.pemeriksaId !== ses.nip && (
                    <Badge
                      variant="outline"
                      className="mt-0.5 w-fit border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] text-blue-700"
                    >
                      Dipantau sebagai PJ
                    </Badge>
                  )}
                </div>
              ),
              cellClassName: "text-slate-700",
            },
            {
              key: "progress",
              header: "Progress",
              render: (row) => (
                <div className="flex items-center justify-center gap-2">
                  <div className="h-1.5 w-12 rounded-full bg-slate-100">
                    <div
                      className={cn(
                        "h-1.5 rounded-full",
                        row.status === "Lengkap" ? "bg-emerald-500" : "bg-amber-500"
                      )}
                      style={{ width: `${(row.itemChecked / row.itemTotal) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-500">
                    {row.itemChecked}/{row.itemTotal}
                  </span>
                </div>
              ),
              headClassName: "text-center",
              cellClassName: "text-center",
            },
            {
              key: "status",
              header: "Status",
              render: (row) => (
                <Badge variant={row.status === "Lengkap" ? "success" : "warning"}>
                  {row.status}
                </Badge>
              ),
              hideOnCard: true,
            },
            {
              key: "kerusakan",
              header: "Kerusakan",
              render: (row) => {
                const nRusak = hitungRusak(row);
                if (nRusak === 0) {
                  return (
                    <span className="text-xs text-slate-400">
                      Tidak ada
                    </span>
                  );
                }
                return (
                  <Badge
                    variant={nRusak > 0 ? "danger" : "outline"}
                    className="text-xs"
                  >
                    {nRusak} item rusak
                  </Badge>
                );
              },
              headClassName: "text-center",
              cellClassName: "text-center",
              hideBelowLg: true,
              hideOnCard: true,
            },
            {
              key: "beritaAcara",
              header: "Berita Acara",
              render: (row) => {
                const nRusak = hitungRusak(row);
                // Jika tidak ada item rusak, BA tidak relevan — tampilkan "-"
                if (nRusak === 0) {
                  return (
                    <span className="text-xs text-slate-400">—</span>
                  );
                }
                const status = baStatus(row);
                const bolehTindakBA =
                  ses.role === "OPERATOR_LAPANGAN" &&
                  !!row.asetId &&
                  pjAsetByRow.get(row.asetId) === ses.nip;
                if (status === null) {
                  // Belum ada BA sama sekali → tampilkan "Belum Dibuat"
                  // dan link aksi khusus bagi PJ kendaraan terkait.
                  return (
                    <div className="flex flex-col items-center gap-1">
                      <Badge variant="danger" className="text-xs">
                        Belum Dibuat
                      </Badge>
                      {bolehTindakBA && (
                        <Link
                          href={`/operator/checklist/${row.id}/berita-acara`}
                          className="text-[11px] font-medium text-primary hover:underline"
                        >
                          Buat sekarang
                        </Link>
                      )}
                    </div>
                  );
                }
                // BA sudah ada — tampilkan statusnya
                const variant: "success" | "warning" | "default" | "danger" =
                  status === "Disetujui"
                    ? "success"
                    : status === "Ditolak"
                      ? "danger"
                      : status === "Diserahkan"
                        ? "warning"
                        : "default";
                return (
                  <div className="flex flex-col items-center gap-1">
                    <Badge variant={variant} className="text-xs">
                      {status}
                    </Badge>
                    {status === "Draf" && bolehTindakBA && (
                      <Link
                        href={`/operator/checklist/${row.id}/berita-acara`}
                        className="text-[11px] font-medium text-primary hover:underline"
                      >
                        Lanjutkan
                      </Link>
                    )}
                  </div>
                );
              },
              headClassName: "text-center",
              cellClassName: "text-center",
              hideBelowLg: true,
              hideOnCard: true,
            },
            {
              key: "aksi",
              header: "Aksi",
              render: (row) => (
                <div
                  className="flex items-center justify-center gap-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Link href={`/operator/checklist/${row.id}`}>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      aria-label={`Lihat detail checklist ${row.unit}`}
                      title={`Lihat detail checklist ${row.unit}`}
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </Link>
                  {/* Aksi edit — untuk operator/akuntor pemilik checklist,
                      atau penanggung jawab aset terkait (validasi & koreksi). */}
                  {(ses.role === "OPERATOR_LAPANGAN" || ses.role === "AKUNTOR") &&
                    (row.pemeriksaId === ses.nip ||
                      (row.asetId && pjAsetByRow.get(row.asetId) === ses.nip)) && (
                      <Link
                        href={`/operator/checklist/${row.id}/edit`}
                        title={`Edit checklist ${row.unit}`}
                        className="relative/group/edit"
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-blue-600 hover:bg-blue-50"
                          aria-label={`Edit checklist ${row.unit}`}
                          title={`Edit checklist ${row.unit}`}
                        >
                          <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        {row.pemeriksaId !== ses.nip && row.asetId && (
                          <span className="pointer-events-none absolute -top-6 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-2 py-1 text-[10px] text-white sm:hover/sm:block group-hover/edit:block">
                            Validasi (PJ aset)
                          </span>
                        )}
                      </Link>
                    )}
                  {/* Aksi hapus — khusus Admin IT (management data). */}
                  {bisaKelola && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-red-600 hover:bg-red-50"
                      aria-label={`Hapus checklist ${row.unit}`}
                      title={`Hapus checklist ${row.unit}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPesanGagalHapus(null);
                        setHapusTarget(row);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              ),
              headClassName: "text-center",
              hideBelowLg: true,
            },
          ]}
          onRowClick={(row) => router.push(`/operator/checklist/${row.id}`)}
        />

        {/* Pagination Controls */}
        {filteredChecklist.length > 0 && (
          <div className="sm:px-2 pt-3">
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
      </div>

      {/* Template Checklist */}
      <div className="sm:px-2 pt-3 border-t sm:border-t-sm sm:border-slate-200">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-primary" />
              Template Checklist Tersedia
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {checklistTemplates.map((template) => (
                <div key={template.id} className="sm:p-2 sm:rounded-sm sm:border sm:border-slate-200 sm:hover:sm:border-primary/50 transition-colors">
                  <div className="flex items-center justify-between mb-1.5">
                    <h3 className="sm:text-sm font-medium text-slate-800">{template.nama}</h3>
                    <Badge variant="outline" className="sm:text-[10px]">{template.kategori}</Badge>
                  </div>
                  <p className="sm:text-xs text-slate-500 mb-2">
                    {template.items.length} item · {template.periode}
                    {countItemKritis(template.id) > 0 && (
                      <> · {countItemKritis(template.id)} kritis</>
                    )}
                  </p>
                  <div className="flex items-center gap-2">
                    <Link href="/operator/checklist" className="sm:flex-1">
                      <Button variant="outline" size="sm" className="w-full">
                        <Eye className="h-2.5 w-2.5 mr-1" />
                        Lihat
                      </Button>
                    </Link>
                    <Link href="/operator/checklist/buat" className="sm:flex-1">
                      <Button size="sm" className="w-full">
                        Gunakan
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-2 sm:flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
              <PencilLine className="mt-0.5 h-2.5 w-2 shrink-0 text-slate-500" />
              <p className="sm:text-xs text-slate-600">
                Peralatan <strong>Medis</strong> dan <strong>Komunikasi</strong>{" "}belum memiliki form template dari kantor. Pemeriksa menulis sendiri item yang diperiksa pada mode{" "}<strong>Input Manual</strong> saat membuat checklist.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Modal konfirmasi hapus (management Admin IT) ─────────────────── */}
      {hapusTarget && (
        <ConfirmDeleteModal
          title="Hapus Checklist Perawatan"
          message={`Checklist unit "${hapusTarget.unit}" tanggal ${hapusTarget.tanggal} (${hapusTarget.itemChecked}/${hapusTarget.itemTotal}) akan dihapus permanen dari database.`}
          targetLabel={`${hapusTarget.unit} · ${hapusTarget.status}`}
          confirmLabel="Hapus Checklist"
          isLoading={sedangMenghapus}
          errorMessage={pesanGagalHapus}
          onDismissError={() => setPesanGagalHapus(null)}
          onConfirm={() => eksekusiHapus()}
          onCancel={() => {
            setPesanGagalHapus(null);
            setHapusTarget(null);
          }}
        />
      )}
    </div>
  );
}