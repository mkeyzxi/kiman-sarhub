"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Ship,
  MapPin,
  Fuel,
  Car,
  Bike,
  Anchor,
  Info,
  Save,
  AlertTriangle,
  Ban,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Label, Textarea } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  users as usersMock,
  cariAsetDmUnit,
  cariAsetDariJenisUnit,
  todayISODate,
  getUserById,
  type FormLogbook,
  type LogbookPerjalanan,
  type Aset,
} from "@/components/shared/mock-data";
import { simpanTahapAwal } from "@/components/shared/logbook-store";
import {
  alasanUnitDipakai,
  checkAsetRusakBerat,
} from "@/components/shared/logbook-guard";
import { useAsets, useLogbooks } from "@/components/shared/use-supabase-data";
import { useSesiUser } from "@/components/shared/use-session";
import { DataLoading, DataError } from "@/components/shared/data-state";
import { cn } from "@/lib/utils";

/**
 * Tahap 1 pencatatan logbook perjalanan.
 *
 * Yang dicatat di sini hanya data keberangkatan. Endurance akhir sengaja tidak
 * ada karena belum diketahui sampai armada kembali — diisi pada tahap 2 lewat
 * tombol "Lanjutkan Pengisian" pada catatan yang sama.
 */

const kategoriLogbookOptions: {
  value: NonNullable<FormLogbook["kategoriUnit"]>;
  label: string;
  icon: React.ElementType;
}[] = [
  { value: "RIB", label: "RIB / Perahu", icon: Ship },
  { value: "RBB", label: "RBB", icon: Ship },
  { value: "Kapal", label: "Kapal", icon: Anchor },
  { value: "Mobil", label: "Mobil", icon: Car },
  { value: "Motor", label: "Motor", icon: Bike },
];

/** Armada laut memakai endurance; armada darat memakai kilometer. */
const ARMADA_LAUT: readonly string[] = ["Kapal", "RBB", "RIB"];

function isArmadaLaut(kategori: FormLogbook["kategoriUnit"]): boolean {
  return kategori !== "" && ARMADA_LAUT.includes(kategori);
}

/**
 * Label operator unit tergantung kategori */
function getOperatorLabel() {
  return "Pengguna";
}

/** Daftar unit berdasarkan kategori, diambil dari master aset real. */
function getUnitOptions(
  kategori: FormLogbook["kategoriUnit"],
  asets: Aset[],
  logbooks: LogbookPerjalanan[]
): {
  value: string;
  label: string;
  disabled: boolean;
  warning?: string;
}[] {
  // Unit yang sedang dipakai/jadwalan: resolusikan jenis_unit tiap catatan
  // logbook berjalan ke asetnya lewat resolver yang sama dengan dashboard —
  // jenis_unit bisa "nama (polisi)", kode, atau nama generik.
  const idUnitTerpakai = new Set(
    logbooks
      .filter((l) =>
        l.status === "Sedang Digunakan" ||
        l.status === "Menunggu Penggunaan"
      )
      .map((l) => cariAsetDariJenisUnit(l.jenisUnit, asets)?.id)
      .filter((id): id is string => !!id)
  );

  // Daftar unit yang sudah jadwalkan (ada logbook sebelumnya dengan status Sedang Digunakan)
  const unitJadwalkan = idUnitTerpakai;

  return asets
    .filter((a) => {
      if (kategori === "Mobil") return a.kategori === "Mobil";
      if (kategori === "Motor") return a.kategori === "Motor";
      if (a.kategori !== "Kapal") return false;
      if (kategori === "RIB") {
        return /RIB|perahu/i.test(a.nama) && !/RBB/i.test(a.nama);
      }
      if (kategori === "RBB") return /RBB/i.test(a.nama);
      if (kategori === "Kapal") return !/RIB|RBB/i.test(a.nama);
      return false;
    })
    .map((a) => {
      const sedangDigunakan = idUnitTerpakai.has(a.id);
      const jadwalkan = unitJadwalkan.has(a.id);
      const rusakPesan = checkAsetRusakBerat(a.kode, asets);
      
      // Unit disabled jika sedang digunakan, sudah jadwalkan, atau rusak berat
      let disabled = sedangDigunakan || jadwalkan;
      let warning: string | undefined;
      
      if (rusakPesan) {
        disabled = true;
        warning = rusakPesan;
      } else if (jadwalkan) {
        warning = `Unit ${a.nama} sudah dijadwalkan — tidak bisa dipinjam`;
      }
      
      const pj = getUserById(a.penanggungJawab)?.nama ?? "-";
      // Nama tampilan pakai "nama referensi" (mis. "RIB 01 - 9 M") — mudah
      // dikenali; kode & NUP sengaja tidak ditampilkan di dropdown.
      const ref = a.namaReferensi?.trim() || a.nama;
      return {
        value: a.kode,
        label: `${ref} · PJ: ${pj}${sedangDigunakan ? " — Sedang Digunakan" : ""}${jadwalkan ? " — Sudah Dijadwalkan" : ""}`,
        disabled,
        warning,
      };
    });
}

/**
 * Bersihkan input endurance saat diketik: hanya izinkan angka dengan satu titik
 * dua, maksimal 3 digit jam dan 2 digit menit.
 */
function sanitizeEndurance(nilai: string): string {
  const parts = nilai.split(":");
  if (parts.length === 1) return parts[0].replace(/\D/g, "").slice(0, 3);

  const jam = (parts[0] ?? "").replace(/\D/g, "").slice(0, 3);
  const menit = parts
    .slice(1)
    .join(":")
    .replace(/\D/g, "")
    .slice(0, 2);
  return `${jam}:${menit}`;
}

/** Format waktu lokal saat ini menjadi `HH:MM` untuk input type="time". */
function currentTimeHHMM(now: Date = new Date()): string {
  const jam = String(now.getHours()).padStart(2, "0");
  const menit = String(now.getMinutes()).padStart(2, "0");
  return `${jam}:${menit}`;
}

const FORM_KOSONG: FormLogbook = {
  tanggal: new Date().toISOString().slice(0, 10),
  jamBerangkat: "",
  jamKembali: "",
  rute: "",
  tujuan: "",
  kategoriUnit: "RIB",
  // jenisUnit diisi di runtime oleh komponen (asset belum tersedia saat modul load).
  jenisUnit: "",
  nahkoda: "",
  jumlahPersonel: "1",
  bbmSebelum: "",
  bbmSesudah: "",
  bbmTambahan: "",
  enduranceAwal: "",
  enduranceAkhir: "",
  kmSebelum: "",
  kmSesudah: "",
  catatan: "",
  // Operasi SAR (diisi di tahap 2)
  adalahOperasi: false,
  jenisOperasi: "",
  hasilOperasi: "",
  keteranganOperasi: "",
};

export default function TambahLogbookPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ses = useSesiUser();
  // Aset dari Supabase — dipakai untuk daftar unit.
  const { data: asetList, loading, error, refetch } = useAsets();
  // Logbook dari Supabase — untuk mengambil kondisi BBM terakhir per unit.
  const { data: logbooks } = useLogbooks();
  const [formData, setFormData] = useState<FormLogbook>(FORM_KOSONG);
  const [errors, setErrors] = useState<Partial<Record<keyof FormLogbook, string>>>(
    {}
  );
  const [errorUmum, setErrorUmum] = useState<string | null>(null);
  const qrScanProcessed = useRef<string | null>(null);
  const defaultJamSetRef = useRef(false);

  // Isi jam berangkat default ke jam lokal saat logbook dibuka (dijalankan
  // setelah mount agar bebas hydration mismatch dan tetap bisa dikosongkan).
  useEffect(() => {
    if (defaultJamSetRef.current) return;
    defaultJamSetRef.current = true;
    const jamSekarang = currentTimeHHMM();
    queueMicrotask(() => {
      setFormData((prev) =>
        prev.jamBerangkat ? prev : { ...prev, jamBerangkat: jamSekarang }
      );
    });
  }, []);

  /**
   * Daftar pengguna untuk opsi Select "Pengguna".
   * Gabungan user mock (diimport dari mock-data) + user login, sehingga
   * nilai default pengguna selalu tersedia di list opsi — Select bisa
   * menampilkan pilihan yang terpilih, bukan placeholder.
   */
  const users = useMemo(() => {
    if (!ses.id) return usersMock;
    const sudahAda = usersMock.some(
      (u) => u.nip === ses.id || u.nama === ses.nama
    );
    if (sudahAda) return usersMock;
    return [
      {
        id: "usr-login",
        nama: ses.nama,
        nip: ses.id,
        role: ses.role,
        email: "",
        noTelepon: "",
        avatar: "",
        aktif: true,
      },
      ...usersMock,
    ];
  }, [ses.id, ses.nama, ses.role]);

  // ─── SET DEFAULT PENGUNA KE USER LOGIN ────────────────────────────────────
  /**
   * Nama default "Pengguna" dari user login. Dipakai sebagai value Select
   * agar selalu ada di list opsi (garansi oleh `users` di atas).
   */
  const namaDefaultPengguna = useMemo(() => {
    if (!ses.nama) return "";
    const diDaftar = users.find((u) => u.nip === ses.id || u.nama === ses.nama);
    return diDaftar?.nama ?? ses.nama;
  }, [users, ses.id, ses.nama]);

  useEffect(() => {
    if (!namaDefaultPengguna) return;
    const t = setTimeout(() => {
      setFormData((prev) => {
        if (!prev.nahkoda) {
          return { ...prev, nahkoda: namaDefaultPengguna };
        }
        return prev;
      });
    }, 0);
    return () => clearTimeout(t);
  }, [namaDefaultPengguna]);

  // ─── AUTO-FILL DARI QR CODE SCAN ──────────────────────────────────────────
  const paramUnit = searchParams.get("unit");

  /**
   * Unit hasil pindai QR yang TIDAK layak dipakai (rusak / sudah dipakai).
   *
   * Diturunkan langsung dari data — bukan disimpan ke state di dalam effect —
   * supaya (a) layar blokir tidak bisa dilewatkan dengan mengetik apa pun di
   * form, dan (b) ikut terbuka sendiri begitu unit diperbaiki atau logbook
   * berjalan-nya diselesaikan.
   */
  const alasanBlokirScan =
    paramUnit && !loading
      ? alasanUnitDipakai(paramUnit, asetList, logbooks)
      : null;

  useEffect(() => {
    if (!paramUnit || loading || qrScanProcessed.current === paramUnit) return;

    // Unit tidak layak → layar blokir yang menanganinya; jangan auto-fill.
    if (alasanBlokirScan) return;

    // Cari aset berdasarkan kode dari query parameter
    const asetScan = asetList.find(
      (a) => a.kode === paramUnit || a.nama === paramUnit
    );
    if (!asetScan) return;

    // Cek logbook terakhir untuk unit ini — apakah user sudah pernah melakukan perjalanan.
    // Resolusi jenis_unit → aset memakai resolver yang sama dengan dashboard,
    // sehingga unit yang benar yang terhubung (bukan unit sejenis mana pun).
    const logbookTerakhir = logbooks.find(
      (l) => cariAsetDariJenisUnit(l.jenisUnit, asetList)?.id === asetScan.id
    );
    const sudahLewatPerjalanan = logbookTerakhir 
      && logbookTerakhir.status === "Selesai"
      && logbookTerakhir.nahkoda === ses.nama;
    
    // Tentukan kategori berdasarkan nama aset
    let kategori: FormLogbook["kategoriUnit"] = "Mobil";
    if (/RIB|perahu/i.test(asetScan.nama) && !/RBB/i.test(asetScan.nama)) {
      kategori = "RIB";
    } else if (/RBB/i.test(asetScan.nama)) {
      kategori = "RBB";
    } else if (/kapal/i.test(asetScan.nama)) {
      kategori = "Kapal";
    } else if (/motor/i.test(asetScan.nama)) {
      kategori = "Motor";
    } else {
      kategori = "Mobil";
    }

    // Mark as processed dan schedule update
    qrScanProcessed.current = paramUnit;
    queueMicrotask(() => {
      // Jika user sudah lewat perjalanan ini sebelumnya, lanjutkan mengisi logbook
      if (sudahLewatPerjalanan) {
        // Isi form dengan data logbook terakhir tapi biarkan operator isi data lengkap
        setFormData((prev) => ({
          ...prev,
          kategoriUnit: kategori,
          jenisUnit: asetScan.kode,
          nahkoda: ses.nama,
          bbmSebelum: logbookTerakhir?.bbmSesudah || "100",
        }));
        return;
      }
      
      // Normal auto-fill untuk peminjaman baru
      setFormData((prev) => ({
        ...prev,
        kategoriUnit: kategori,
        jenisUnit: asetScan.kode,
        nahkoda: ses.nama,
        bbmSebelum: logbookTerakhir?.bbmSesudah || "100",
      }));
    });
  }, [paramUnit, loading, asetList, logbooks, ses.nama, alasanBlokirScan]);

  const unitOptions = useMemo(
    () => getUnitOptions(formData.kategoriUnit, asetList, logbooks),
    [formData.kategoriUnit, asetList, logbooks]
  );

  const laut = isArmadaLaut(formData.kategoriUnit);

  if (loading) {
    return <DataLoading label="Menyiapkan form logbook…" />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat aset dari database"
      />
    );
  }

  /**
   * Pindai QR menunjuk unit yang tidak boleh dipinjam (kondisi rusak atau
   * sudah dipakai / dijadwalkan) → tampilkan layar blokir, BUKAN form yang
   * bisa diisi. Banner error lama tidak dipakai karena bisa hilang sendiri
   * begitu operator mengetik di field mana pun.
   */
  if (alasanBlokirScan) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/operator/logbook">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Kembali"
              title="Kembali ke daftar logbook"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Button>
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-800">
              Logbook Tidak Dapat Dibuat
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Hasil pindai QR unit <code className="font-mono">{paramUnit}</code>
            </p>
          </div>
        </div>

        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 p-6"
        >
          <div className="flex items-start gap-3">
            <Ban className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-wide text-rose-700">
                Pencatatan keberangkatan diblokir
              </p>
              <p className="text-sm leading-relaxed text-rose-900">
                {alasanBlokirScan}
              </p>
              <p className="text-sm leading-relaxed text-rose-700">
                Logbook keberangkatan baru tidak dapat dibuat untuk unit ini.
                Selesaikan perbaikan terlebih dahulu, atau pilih unit lain yang
                kondisinya baik dan belum dipakai.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/operator/logbook">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Daftar Logbook
            </Button>
          </Link>
          <Button onClick={() => router.push("/operator/logbook/tambah")}>
            Pilih Unit Lain
          </Button>
        </div>
      </div>
    );
  }

  /** Perbarui satu field dan bersihkan errorassociated-nya. */
  const setField = <K extends keyof FormLogbook>(
    key: K,
    value: FormLogbook[K]
  ) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setErrorUmum(null);
  };

  const handleKategoriChange = (kategori: FormLogbook["kategoriUnit"]) => {
    const units = getUnitOptions(kategori, asetList, logbooks);
    const keDarat = kategori === "Mobil" || kategori === "Motor";
    // Pilih unit pertama yang tidak disabled
    const unitTersedia = units.find((u) => !u.disabled);
    setFormData((prev) => ({
      ...prev,
      kategoriUnit: kategori,
      jenisUnit: unitTersedia?.value ?? "",
      kmSebelum: keDarat ? prev.kmSebelum : "",
      enduranceAwal: keDarat ? "" : prev.enduranceAwal,
    }));
    setErrors({});
    setErrorUmum(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.jenisUnit) {
      setErrors((prev) => ({ ...prev, jenisUnit: "Pilih unit terlebih dahulu" }));
      setErrorUmum("Unit belum dipilih.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Cek kelayakan unit sebelum menyimpan: kondisi rusak ATAU sudah
    // dipakai/dijadwalkan (sama dengan cek di dropdown & layar blokir QR).
    const rusakPesan = alasanUnitDipakai(formData.jenisUnit, asetList, logbooks);
    if (rusakPesan) {
      setErrorUmum(rusakPesan);
      setErrors({ jenisUnit: rusakPesan });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (formData.tanggal > todayISODate()) {
      setErrors((prev) => ({ ...prev, tanggal: "Tanggal tidak boleh di masa depan." }));
      setErrorUmum("Tanggal tidak valid.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Resolusi aset dari teks form memakai daftar aset DATABASE (Supabase),
    // bukan daftar mock — master data yang benar adalah yang di database.
    const asetUnit = cariAsetDmUnit(formData.jenisUnit, asetList);
    // Simpan identitas yang bisa dibedakan per unit: nama resmi + nomor
    // polisi di dalam kurung (mis. "Sepeda Motor (B 3184 PKQ)"). Nama resmi
    // saja generik ("Sepeda Motor" dipakai 4 unit) sehingga status "Sedang
    // digunakan" tidak bisa diikat ke unit yang benar.
    const jenisUnitTersimpan = asetUnit
      ? asetUnit.noPolisi
        ? `${asetUnit.nama} (${asetUnit.noPolisi})`
        : asetUnit.nama
      : formData.jenisUnit;
    const hasil = simpanTahapAwal({
      ...formData,
      jenisUnit: jenisUnitTersimpan,
    }, ses.nip);

    if ("error" in hasil) {
      setErrors(hasil.errors as Partial<Record<keyof FormLogbook, string>>);
      setErrorUmum(hasil.error);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    // Tahap 1 selesai — arahkan operator ke daftar agar bisa melanjutkan Filling.
    router.push("/operator/logbook");
  };

  const KategoriIcon =
    kategoriLogbookOptions.find((k) => k.value === formData.kategoriUnit)?.icon ??
    Ship;

  const rutePlaceholder = laut
    ? "Contoh: Dermaga Mamuju - Perairan Mamuju"
    : "Contoh: Kantor SAR Mamuju - Desa Binanga";

  const tujuanPlaceholder = laut
    ? "Contoh: Patroli rutin, Operasi evakuasi, Sosialisasi"
    : "Contoh: Patroli darat, Evakuasi korban, Distribusi logistik";

  const catatanPlaceholder = laut
    ? "Kondisi laut, cuaca, insiden, atau keterangan lain..."
    : "Kondisi jalan, cuaca, insiden, atau keterangan lain...";

  // Unit yang sedang terpilih beserta peringatannya (rusak berat / sudah dijadwalkan).
  const warningUnitTerpilih =
    unitOptions.find((u) => u.value === formData.jenisUnit)?.warning ?? null;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 lg:space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <Link href="/operator/logbook">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Kembali"
            title="Kembali ke daftar logbook"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
        </Link>
        <div>
          <h1 className="text-lg font-bold text-slate-800 sm:text-xl">
            Tambah Logbook Perjalanan
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tahap 1: catat data keberangkatan armada
          </p>
        </div>
      </div>

      {/* Penjelasan alur dua tahap */}
      <div className="flex gap-3 rounded-lg border border-blue-200 bg-blue-50 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden />
        <div className="space-y-2 text-sm text-blue-900">
          <p>
            Pencatatan dilakukan dua tahap agar tidak perlu mengisi ulang dari
            awal saat armada belum kembali.
          </p>
          <ol className="ml-4 list-decimal space-y-1 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:space-y-0">
            <li>
              <span className="font-medium">Tahap 1 (halaman ini)</span>, simpan
              data keberangkatan. Endurance awal wajib diisi untuk armada laut.
            </li>
            <li>
              <span className="font-medium">Tahap 2 (nanti)</span>, buka lagi
              catatan yang sama lewat tombol{" "}
              <span className="font-medium">Lanjutkan Pengisian</span> untuk
              mengisi jam kembali, endurance akhir, dan BBM sesudah. Catatan ini
              diperbarui, bukan dibuat baru.
            </li>
          </ol>
          <p>
            Status hanya menjadi <span className="font-medium">Selesai</span>{" "}
            setelah seluruh data wajib tahap 2 terisi.
          </p>
        </div>
      </div>

      {errorUmum && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700"
        >
          {errorUmum} Lengkapi dulu kolom yang ditandai merah.
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5 lg:space-y-6">
        {/* Penanda tahap */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Tahap 1 dari 2</Badge>
          <span className="text-sm text-slate-600">
            Data keberangkatan. Endurance akhir diisi setelah kembali.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-6">
          {/* Jadwal */}
          <Card className="p-4 sm:p-5">
            <h2 className="mb-4 text-lg font-semibold text-slate-800">
              Jadwal Perjalanan
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Field
                label="Tanggal"
                htmlFor="tanggal"
                error={errors.tanggal}
              >
                <Input
                  id="tanggal"
                  type="date"
                  max={todayISODate()}
                  value={formData.tanggal}
                  onChange={(e) => setField("tanggal", e.target.value)}
                  className={cn(errors.tanggal && "border-red-300")}
                />
              </Field>

              <Field
                label="Jam Berangkat"
                htmlFor="jamBerangkat"
                error={errors.jamBerangkat}
                hint="Kosongkan bila armada masih menunggu keberangkatan."
              >
                <Input
                  id="jamBerangkat"
                  type="time"
                  value={formData.jamBerangkat}
                  onChange={(e) => setField("jamBerangkat", e.target.value)}
                  className={cn(errors.jamBerangkat && "border-red-300")}
                />
              </Field>
            </div>
          </Card>

          {/* Rute & Tujuan */}
          <Card className="p-4 sm:p-5">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-800">
              <MapPin className="h-5 w-5 text-primary" aria-hidden="true" />
              Rute &amp; Tujuan
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <Field label="Rute" htmlFor="rute" error={errors.rute}>
                <Input
                  id="rute"
                  placeholder={rutePlaceholder}
                  value={formData.rute}
                  onChange={(e) => setField("rute", e.target.value)}
                  className={cn(errors.rute && "border-red-300")}
                />
              </Field>
              <Field
                label="Tujuan Kegiatan"
                htmlFor="tujuan"
                error={errors.tujuan}
              >
                <Input
                  id="tujuan"
                  placeholder={tujuanPlaceholder}
                  value={formData.tujuan}
                  onChange={(e) => setField("tujuan", e.target.value)}
                  className={cn(errors.tujuan && "border-red-300")}
                />
              </Field>
            </div>
          </Card>

          {/* Unit & Personel */}
          <Card className="p-4 sm:p-5 lg:col-span-2">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-800">
              <KategoriIcon className="h-5 w-5 text-primary" aria-hidden="true" />
              Unit &amp; Personel
            </h2>

            <div className="mb-5">
              <Label>Kategori Unit</Label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
                {kategoriLogbookOptions.map((opt) => {
                  const isActive = formData.kategoriUnit === opt.value;
                  const IconComp = opt.icon;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleKategoriChange(opt.value)}
                      className={cn(
                        "flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-all",
                        isActive
                          ? "border-primary bg-primary/10 text-primary ring-2 ring-primary/20"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                      )}
                    >
                      <IconComp className="h-4 w-4" aria-hidden="true" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {errors.kategoriUnit && (
                <p className="mt-1 text-xs text-red-600">{errors.kategoriUnit}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <Field label="Jenis Unit" htmlFor="jenisUnit" error={errors.jenisUnit}>
                  <Select
                    id="jenisUnit"
                    value={formData.jenisUnit}
                    onChange={(e) => setField("jenisUnit", e.target.value)}
                  >
                    {unitOptions.length === 0 && (
                      <option value="">Tidak ada unit tersedia</option>
                    )}
                    {unitOptions.length > 0 && <option value="">Pilih unit</option>}
                    {unitOptions.map((u) => (
                      <option
                        key={u.value}
                        value={u.value}
                        disabled={u.disabled}
                      >
                        {u.warning ? `⚠ ${u.warning} — ${u.label}` : u.label}
                      </option>
                    ))}
                  </Select>

                  {/* Peringatan tegas untuk unit terpilih yang rusak berat /
                      sudah dijadwalkan — dilarang dipinjam. */}
                  {warningUnitTerpilih && (
                    <div
                      role="alert"
                      className="mt-2 flex items-start gap-2 rounded-lg border border-red-300 bg-red-100 p-3 text-sm font-semibold text-red-800"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>⚠ {warningUnitTerpilih}</span>
                    </div>
                  )}
                </Field>
              </div>

              <div className="lg:col-span-4">
                <Field
                  label={getOperatorLabel()}
                  htmlFor="operator"
                  error={errors.nahkoda}
                >
                  <Select
                    id="operator"
                    value={formData.nahkoda}
                    onChange={(e) => setField("nahkoda", e.target.value)}
                  >
                    <option value="">
                      Pilih {getOperatorLabel().toLowerCase()}
                    </option>
                    {users
                      .filter((u) => u.aktif)
                      .map((u) => (
                        <option key={u.id} value={u.nama}>
                          {u.nama}
                        </option>
                      ))}
                  </Select>
                </Field>
              </div>

              <div className="lg:col-span-3">
                <Field
                  label="Jumlah Personel"
                  htmlFor="jumlahPersonel"
                  error={errors.jumlahPersonel}
                >
                  <Input
                    id="jumlahPersonel"
                    type="number"
                    min={1}
                    value={formData.jumlahPersonel}
                    onChange={(e) => setField("jumlahPersonel", e.target.value)}
                    className={cn(errors.jumlahPersonel && "border-red-300")}
                  />
                </Field>
              </div>
            </div>
          </Card>

          {/* Kondisi Armada saat keberangkatan */}
          <Card className="p-4 sm:p-5 lg:col-span-2">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-slate-800">
              <Fuel className="h-5 w-5 text-primary" aria-hidden="true" />
              Kondisi Saat Berangkat
            </h2>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
              <div className="space-y-4 lg:col-span-6">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field
                    label="BBM Sebelum (%)"
                    htmlFor="bbmSebelum"
                    error={errors.bbmSebelum}
                  >
                    <Input
                      id="bbmSebelum"
                      type="number"
                      min={0}
                      max={100}
                      placeholder="Contoh: 90"
                      value={formData.bbmSebelum}
                      onChange={(e) => setField("bbmSebelum", e.target.value)}
                      className={cn(errors.bbmSebelum && "border-red-300")}
                    />
                  </Field>

                  {laut ? (
                    <Field
                      label="Endurance Awal (HH:MM)"
                      htmlFor="enduranceAwal"
                      error={errors.enduranceAwal}
                      hint="Wajib diisi untuk armada laut. Format jam:menit, contoh 80:30."
                    >
                      <Input
                        id="enduranceAwal"
                        inputMode="numeric"
                        placeholder="Contoh: 80:30"
                        value={formData.enduranceAwal}
                        onChange={(e) =>
                          setField("enduranceAwal", sanitizeEndurance(e.target.value))
                        }
                        className={cn(errors.enduranceAwal && "border-red-300")}
                      />
                    </Field>
                  ) : (
                    <Field
                      label="Kilometer Awal (KM)"
                      htmlFor="kmSebelum"
                      error={errors.kmSebelum}
                    >
                      <Input
                        id="kmSebelum"
                        type="number"
                        min={0}
                        placeholder="Contoh: 45230"
                        value={formData.kmSebelum}
                        onChange={(e) => setField("kmSebelum", e.target.value)}
                        className={cn(errors.kmSebelum && "border-red-300")}
                      />
                    </Field>
                  )}
                </div>

                <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                  {laut
                    ? "Endurance akhir, jam kembali, dan BBM sesudah diisi pada tahap 2 setelah armada kembali."
                    : "Kilometer akhir, jam kembali, dan BBM sesudah diisi pada tahap 2 setelah kendaraan kembali."}
                </p>
              </div>

              <div className="lg:col-span-6">
                <Field label="Catatan" htmlFor="catatan">
                  <Textarea
                    id="catatan"
                    rows={4}
                    placeholder={catatanPlaceholder}
                    value={formData.catatan}
                    onChange={(e) => setField("catatan", e.target.value)}
                    className="lg:min-h-[124px]"
                  />
                </Field>
              </div>
            </div>
          </Card>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-slate-600">
            Setelah disimpan, catatan dapat dibuka kembali kapan saja untuk
            melengkapi data kepulangan.
          </p>
          <div className="flex items-center justify-end gap-3">
            <Link href="/operator/logbook">
              <Button
                variant="outline"
                type="button"
                title="Batal dan kembali ke daftar logbook"
              >
                Batal
              </Button>
            </Link>
            <Button type="submit" title="Simpan data awal keberangkatan armada">
              <Save className="h-4 w-4" aria-hidden="true" />
              Simpan Data Awal
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

/** Pembungkus label + input + pesan error agar seragam di seluruh form. */
function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}