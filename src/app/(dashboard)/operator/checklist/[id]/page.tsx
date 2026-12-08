"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bike,
  Car,
  Ship,
  Package,
  ClipboardCheck,
  Calendar,
  User,
  CheckCircle2,
  FileText,
  Printer,
  ShieldAlert,
  Tag,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button, buttonVariants } from "@/components/ui/button";
import RincianItemTable from "./rincian-item-table";
import TombolBeritaAcara from "./tombol-berita-acara";
import { useChecklistsCombined } from "@/components/shared/checklist-store";
import { kembalikanAsetBaik, serahkanKerusakanAset } from "@/components/shared/db-writes";
import { DataLoading, DataError } from "@/components/shared/data-state";
import {
  checklistTemplates,
  formatTanggal,
  getUserById,
} from "@/components/shared/mock-data";
import {
  ArrowRight,
  ClipboardList,
  FilePlus2,
  FolderOpen,
  Wrench,
} from "lucide-react";
import {
  useAsets,
  useAsetById,
  useSupabaseUsers,
} from "@/components/shared/use-supabase-data";
import {
  DokumenChecklist,
  type InfoUnitDokumen,
} from "@/components/shared/dokumen-checklist";
import { useSesiUser } from "@/components/shared/use-session";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { CheckCircle2 as CheckCircleIcon, RefreshCw, AlertTriangle as AlertTri, Loader2 } from "lucide-react";
import "@/components/shared/dokumen-cetak-print.css";

const unitIcon = {
  Kapal: Ship,
  Mobil: Car,
  Motor: Bike,
  Perahu: Package,
} as const;

export default function DetailChecklistPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const ses = useSesiUser();

  // State proses validasi / serah kerusakan (tombol khusus operator PJ).
  const [prosesValidasi, setProsesValidasi] = useState<"baik" | "rusak" | null>(null);
  const [pesanValidasi, setPesanValidasi] = useState<string | null>(null);

  // Checklist dari Supabase + data sesi berjalan (in-memory), digabung.
  const { data, loading, error, refetch } = useChecklistsCombined();
  // Master BMN untuk melengkapi identitas unit pada dokumen cetak.
  const { data: asetList, loading: loadingAsets } = useAsets();
  const { data: userSemua } = useSupabaseUsers();
  const checklist = data.find((c) => c.id === id);
  // Detail aset terkait — dipakai untuk menentukan hak PJ (isPJAset).
  const { data: asetDetail, loading: loadingAset } = useAsetById(
    checklist?.asetId
  );
  const asetFallback = checklist
    ? checklist.asetId
      ? asetList.find((a) => a.id === checklist.asetId)
      : asetList.find((a) => a.nama === checklist.unit)
    : undefined;
  const asetTerkait = asetDetail ?? asetFallback;

  /**
   * Hak PJ baru bisa diputuskan setelah daftar aset & detail aset selesai
   * dimuat. Selama masih ada yang loading, akses masih "tidak pasti" —
   * halaman tetap loading, JANGAN tolak. Ini mencegah flash "Akses
   * Ditolak" sementara yang kemudian hilang sendiri (bug race-condition).
   */
  const aksesTetap = !loading && !loadingAsets && !loadingAset;

  // Identifikasi pemilik checklist (pemeriksaId === NIP user login).
  const pemilik = checklist?.pemeriksaId && checklist.pemeriksaId === ses.nip;

  /**
   * Operator lapangan / akun kantor yang menjadi PENANGGUNG JAWAB aset
   * checklist ini boleh memvalidasi & mengedit (mis. koreksi item rusak
   * menjadi Baik setelah dicek langsung ke unit).
   */
  const isPJAset =
    ses.role === "OPERATOR_LAPANGAN" || ses.role === "AKUNTOR"
      ? Boolean(ses.nip && asetTerkait?.penanggungJawab === ses.nip)
      : false;

  const bisaEdit =
    ses.role === "ADMIN_IT" ||
    (ses.role === "OPERATOR_LAPANGAN" && (pemilik || isPJAset)) ||
    (ses.role === "AKUNTOR" && (pemilik || isPJAset));

  if (loading || loadingAsets || loadingAset) {
    return <DataLoading label="Memuat detail checklist…" />;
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

  // Akses ditolak HANYA bila data sudah lengkap dimuat (aksesTetap) —
  // bukan saat query aset masih jalan. Tanpa kondisi ini, halaman sempat
  // menampilkan "Akses Ditolak" sesaat lalu berganti normal sendiri,
  // dan pemanggilan ulang komponen membuat state form/validasi terlempar.
  if (aksesTetap && !bisaEdit) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <ShieldAlert className="h-12 w-12 text-rose-300" />
        <h1 className="text-xl font-bold text-slate-800">Akses Ditolak</h1>
        <p className="text-sm text-slate-500">
          Anda tidak memiliki akses ke detail checklist ini. Hanya pemilik
          checklist, penanggung jawab aset terkait, atau Admin IT yang dapat
          membuka halaman ini.
        </p>
        <Link href="/operator/checklist">
          <Button variant="outline">Kembali ke daftar checklist</Button>
        </Link>
      </div>
    );
  }

  if (!checklist) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <FileText className="h-12 w-12 text-slate-300" />
        <h1 className="text-xl font-bold text-slate-800">
          Checklist tidak ditemukan
        </h1>
        <p className="text-sm text-slate-500">
          Checklist dengan ID &quot;{id}&quot; tidak tersedia.
        </p>
        <Link href="/operator/checklist">
          <Button variant="outline">Kembali ke Daftar Checklist</Button>
        </Link>
      </div>
    );
  }

  const Icon = unitIcon[checklist.jenisUnit] ?? Package;
  const template = checklistTemplates.find((t) => t.id === checklist.templateId);
  const persen =
    checklist.itemTotal > 0
      ? Math.round((checklist.itemChecked / checklist.itemTotal) * 100)
      : 0;

  const rusakCount = checklist.items.filter(
    (i) => i.kondisi === "Rusak Ringan" || i.kondisi === "Rusak Berat"
  ).length;
  const belumCount = checklist.items.filter(
    (i) => i.kondisi === "Belum Diperiksa"
  ).length;

  // Unit terkait dari master BMN: pakai asetId bila ada, fallback cocok
  // dengan nama unit. Dipakai dokumen cetak (nama referensi, kode, dll).
  const aset = checklist.asetId
    ? asetList.find((a) => a.id === checklist.asetId)
    : asetList.find((a) => a.nama === checklist.unit);
  const unitInfo: InfoUnitDokumen | null = aset
    ? {
        nama: aset.nama,
        namaReferensi: aset.namaReferensi,
        kode: aset.kode,
        nup: aset.nup,
        noPolisi: aset.noPolisi,
        merk: aset.merk,
        tipe: aset.tipe,
        lokasi: aset.lokasi,
        penanggungJawab: aset.penanggungJawab,
      }
    : null;

  // Nama penanggung jawab (PJ) aset — kolom master BMN menyimpan NIP;
  // konversi ke nama via tabel users (fallback: NIP polos bila belum ada
  // di database). Dipakai kartu ringkasan pemeriksaan.
  const pjNama =
    unitInfo?.penanggungJawab
      ? userSemua.find((u) => u.nip === unitInfo.penanggungJawab)?.nama ??
        getUserById(unitInfo.penanggungJawab)?.nama ??
        unitInfo.penanggungJawab
      : null;

  /**
   * Format tanggal dengan hari nol ("09 Oktober 2026") — konsisten dengan
   * dokumen cetak (useTanggalDoc di dokumen-checklist.tsx).
   * Parsing manual agar tidak bergantung timezone browser.
   */
  const formatTanggalDokumen = (iso: string) => {
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return iso;
    const [ , y, mo, d] = m;
    const bulan = [
      "","Januari","Februari","Maret","April","Mei","Juni",
      "Juli","Agustus","September","Oktober","November","Desember",
    ];
    return `${d} ${bulan[Number(mo)] ?? ""} ${y}`;
  };

  const info = [
    { icon: Calendar, label: "Tanggal", value: formatTanggalDokumen(checklist.tanggal) },
    { icon: User, label: "Pemeriksa", value: checklist.pemeriksa },
    { icon: Tag, label: "Nama Referensi", value: unitInfo?.namaReferensi || "-" },
    {
      icon: ShieldCheck,
      label: "PJ Kendaraan",
      value: pjNama ?? "-",
    },
    { icon: ClipboardCheck, label: "Template", value: template?.nama ?? "-" },
    {
      icon: CheckCircle2,
      label: "Item Diperiksa",
      value: `${checklist.itemChecked} / ${checklist.itemTotal}`,
    },
  ];

  // ── Hak aksi per role (dipakai panel Aksi + gate tombol BA) ───────────
  // BA HANYA boleh dibuat/diisi oleh OPERATOR_LAPANGAN yang sekaligus menjadi
  // PENANGGUNG JAWAB aset/kendaraan tersebut. Role lain (termasuk AKUNTOR,
  // operator non-PJ, dan ADMIN_IT) hanya melihat statusnya di detail checklist.
  const bisaIsiBA: boolean = isPJAset && ses.role === "OPERATOR_LAPANGAN";
  // Panel PJ khusus (laporkan kerusakan / kembalikan aset ke baik) hanya
  // untuk OPERATOR_LAPANGAN yang sekaligus PJ aset. AKUNTOR tidak perlu.
  const bisaValidasiPJ = isPJAset && ses.role !== "AKUNTOR";

  return (
    <div className="ba-page space-y-4">
      <div className="no-print space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/operator/checklist"
            aria-label="Kembali ke daftar checklist"
            className="inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary-light">
              <Icon className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-800">
                Detail Checklist
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">{checklist.unit}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <Badge
            variant={checklist.status === "Lengkap" ? "success" : "warning"}
            className="w-fit px-3 py-1 text-sm"
          >
            {checklist.status}
          </Badge>
        </div>
      </div>

      {/* ── Panel Aksi (tersusun rapi, per role) ──────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-primary" />
            Aksi Pemeriksaan
          </CardTitle>
          <p className="text-xs text-slate-500">
            Pilihan aksi sesuai peran Anda — tumpuk tombol yang dulu sudah
            disederhanakan.
          </p>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* 1. Lanjutkan / Lengkapi pengisian */}
          <div className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-slate-700">
              <ClipboardList className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Pengisian
              </span>
            </div>
            {belumCount > 0 && bisaEdit ? (
              <Link
                href={`/operator/checklist/buat?draft=${id}`}
                className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 hover:bg-amber-100"
              >
                <ArrowRight className="h-3.5 w-3.5" />
                Lanjutkan Pengisian ({belumCount} item tersisa)
              </Link>
            ) : (
              <span className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Semua item sudah diperiksa
              </span>
            )}
            {belumCount === 0 && !bisaEdit && (
              <span className="mt-auto text-xs text-slate-400">
                Status saja — Anda tidak berwenang mengedit.
              </span>
            )}
          </div>

          {/* 2. Edit / Validasi & Edit */}
          <div className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-slate-700">
              <ArrowRight className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Edit
              </span>
            </div>
            {bisaEdit ? (
              <>
                <Link
                  href={`/operator/checklist/${id}/edit`}
                  className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100"
                >
                  {/* <ArrowRight className="h-3.5 w-3.5" /> */}
                  {isPJAset && !pemilik ? "Validasi & Edit" : "Edit Checklist"}
                </Link>
                {isPJAset && !pemilik && (
                  <span className="text-[11px] text-slate-500">
                    Atas nama penanggung jawab aset
                  </span>
                )}
              </>
            ) : (
              <span className="mt-auto text-xs text-slate-400">
                Tidak dapat diedit untuk role Anda.
              </span>
            )}
          </div>

          {/* 3. Berita Acara */}
          <div className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-slate-700">
              <FilePlus2 className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Berita Acara
              </span>
            </div>
            <TombolBeritaAcara
              checklistId={id}
              adaRusak={rusakCount > 0}
              draftBelumLengkap={belumCount > 0}
              boleh={bisaIsiBA}
            />
            {rusakCount === 0 && (
              <span className="mt-auto text-xs text-slate-400">
                Tanpa item rusak — tidak perlu BA.
              </span>
            )}
          </div>

          {/* 4. Cetak / Pratinjau */}
          <div className="flex flex-col gap-1.5 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-slate-700">
              <FolderOpen className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Dokumen
              </span>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Printer className="h-3.5 w-3.5" />
              Cetak / Simpan PDF
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Ringkasan */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-primary" />
            Ringkasan Pemeriksaan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {info.map((item) => (
              <div key={item.label} className="flex items-start gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-light">
                  <item.icon className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-slate-500">
                    {item.label}
                  </p>
                  <p className="text-sm font-medium text-slate-800">
                    {item.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
              <span>Progres pengisian</span>
              <span>
                {checklist.itemChecked} dari {checklist.itemTotal} item
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100">
              <div
                className={cn(
                  "h-2.5 rounded-full transition-all",
                  persen === 100
                    ? "bg-emerald-500"
                    : persen >= 50
                      ? "bg-amber-500"
                      : "bg-rose-500"
                )}
                style={{ width: `${persen}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Badge variant="success">
              {checklist.itemChecked - rusakCount - belumCount} Baik
            </Badge>
            {rusakCount > 0 && (
              <Badge variant="danger">{rusakCount} Rusak</Badge>
            )}
            {belumCount > 0 && (
              <Badge variant="outline">{belumCount} Belum Diperiksa</Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Aksi validasi PJ: kembalikan aset ke Baik atau laporkan kerusakan */}
      {/*
       * Panel ini KHUSUS operator lapangan yang sekaligus penanggung jawab
       * aset. AKUNTOR (akun kantor) tidak melihat panel ini — bagi AKUNTOR,
       * "laporkan kerusakan" dan "kembalikan aset" bukan alur kerja mereka.
       */}
      {bisaValidasiPJ && belumCount === 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            {prosesValidasi === null ? (
              <>
                {rusakCount > 0 ? (
                  <AlertTri className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                ) : (
                  <CheckCircleIcon className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                )}
                <p className="text-sm text-blue-800">
                  {rusakCount > 0
                    ? `Terdeteksi ${rusakCount} item rusak. Silakan laporkan untuk tindak lanjut.`
                    : "Semua item baik. Anda dapat mengonfirmasi aset kembali ke status Baik."}
                </p>
              </>
            ) : (
              <div className="flex items-center gap-2 text-blue-800">
                <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
                <p className="text-sm">
                  {prosesValidasi === "baik"
                    ? "Mengembalikan aset ke status Baik…"
                    : "Melaporkan kerusakan aset…"}
                </p>
              </div>
            )}
          </div>
          {prosesValidasi === null && (
            <div className="flex gap-2">
              {rusakCount > 0 ? (
                <Button
                  size="sm"
                  className="gap-1.5 bg-rose-600 hover:bg-rose-700"
                  onClick={async () => {
                    if (!checklist.asetId || !ses.nip) return;
                    setProsesValidasi("rusak");
                    setPesanValidasi(null);
                    try {
                      await serahkanKerusakanAset(
                        checklist.asetId,
                        "Rusak Ringan",
                        `Validasi PJ ${ses.nama}: ${rusakCount} item rusak terdeteksi.`
                      );
                      await refetch();
                    } catch (e) {
                      setPesanValidasi(
                        e instanceof Error ? e.message : "Gagal melaporkan kerusakan."
                      );
                    } finally {
                      setProsesValidasi(null);
                    }
                  }}
                >
                  <AlertTri className="h-4 w-4" />
                  Laporkan Kerusakan
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                  onClick={async () => {
                    if (!checklist.asetId || !ses.nip) return;
                    setProsesValidasi("baik");
                    setPesanValidasi(null);
                    try {
                      await kembalikanAsetBaik(
                        checklist.asetId,
                        `Validasi PJ ${ses.nama}: semua item baik, aset kembali Standby.`
                      );
                      await refetch();
                    } catch (e) {
                      setPesanValidasi(
                        e instanceof Error ? e.message : "Gagal memulihkan aset."
                      );
                    } finally {
                      setProsesValidasi(null);
                    }
                  }}
                >
                  <RefreshCw className="h-4 w-4" />
                  Kembalikan Aset ke Baik
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      {pesanValidasi && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <AlertTri className="h-4 w-4 shrink-0 text-rose-600" />
          {pesanValidasi}
        </div>
      )}

      {/* Rincian item */}
      <Card>
        <CardHeader>
          <CardTitle>Rincian Item Checklist</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <RincianItemTable items={checklist.items} />
        </CardContent>
      </Card>

      {/* Catatan */}
      <Card>
        <CardHeader>
          <CardTitle>Catatan Pemeriksa</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
            {checklist.catatan || "Tidak ada catatan."}
          </p>
        </CardContent>
      </Card>
      </div>

      {/* ── Pratinjau dokumen (identik dengan dokumen berita acara) ───────── */}
      <DokumenChecklist
        checklist={checklist}
        templateNama={template?.nama}
        unit={unitInfo}
        penanggungJawab={pjNama ?? undefined}
      />
    </div>
  );
}