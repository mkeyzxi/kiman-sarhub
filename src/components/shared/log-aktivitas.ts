/**
 * Helper Log Aktivitas — mendeterminasi kategori modul, status, dan
 * metadata teknis dari sebuah baris `activity_log`.
 *
 * Skema backend `public.activity_log` hanya menyimpan:
 *   id, user_id (NIP), aksi, target, tanggal, detail
 * Tidak ada kolom terpisah untuk status/IP/UA/endpoint, sehingga nilai
 * tersebut DITERMINASI dari `target` (modul) + `aksi` (jenis) + `detail`
 * (payload teks). Fungsi di sini memusatkan aturan tersebut agar halaman
 * daftar & detail konsisten.
 */

import type { LogAktivitasMapped } from "@/components/shared/supabase-mock-mapper";
import type { UserRole } from "@/types/supabase";

/** Kategori modul log yang bisa difilter. */
export type LogKategori =
  | "Semua"
  | "AUTH"
  | "Pengguna"
  | "BMN"
  | "Logbook"
  | "Checklist"
  | "Berita Acara"
  | "Laporan"
  | "Sistem";

export interface OpsiFilterKategori {
  value: LogKategori;
  label: string;
}

/** Daftar opsi filter kategori modul. */
export const kategoriLogOpsi: OpsiFilterKategori[] = [
  { value: "Semua", label: "Semua" },
  { value: "AUTH", label: "Login / Auth" },
  { value: "Pengguna", label: "Pengguna" },
  { value: "BMN", label: "BMN / Aset" },
  { value: "Logbook", label: "Logbook" },
  { value: "Checklist", label: "Checklist" },
  { value: "Berita Acara", label: "Berita Acara" },
  { value: "Laporan", label: "Laporan" },
  { value: "Sistem", label: "Sistem" },
];

/** Peta kategori → warna dot (untuk daftar log di dashboard). */
export const kategoriWarnaDot: Record<Exclude<LogKategori, "Semua">, string> = {
  AUTH: "bg-blue-500",
  Pengguna: "bg-emerald-500",
  BMN: "bg-amber-500",
  Logbook: "bg-indigo-500",
  Checklist: "bg-teal-500",
  "Berita Acara": "bg-violet-500",
  Laporan: "bg-sky-500",
  Sistem: "bg-slate-400",
};

/**
 * Determinasi kategori modul dari `target`/`aksi` log.
 * `target` adalah string bebas (mis. "asets", "checklist_harian", "Logbook Motor"),
 * jadi dicocokkan lewat kata kunci ke bawah.
 */
export function kategoriLog(
  log: Pick<LogAktivitasMapped, "aksi" | "target">
): LogKategori {
  const teks = `${log.target} ${log.aksi}`.toLowerCase();

  // Kategori berbasis kata kunci target.
  if (/berita\.?acara/.test(teks)) {
    return "Berita Acara";
  }
  if (/checklist/.test(teks)) return "Checklist";
  if (/logbook|jurnal|absensi|peamanan/.test(teks)) return "Logbook";
  if (/aset|bmn|armada|maintenance|perawatan|riwayat_aset/.test(teks)) {
    return "BMN";
  }
  if (/pengguna|users|account|profil|password/.test(teks)) return "Pengguna";
  if (/login|logout|auth|sesi/.test(teks)) {
    return "AUTH";
  }
  if (/laporan|export|cetak|analisis/.test(teks)) return "Laporan";
  if (/notifikasi|sistem|backup|audit/.test(teks)) return "Sistem";

  // Fallback dari `aksi` saja.
  switch (log.aksi) {
    case "LOGIN":
    case "LOGOUT":
      return "AUTH";
    case "EXPORT":
      return "Laporan";
    default:
      return "Sistem";
  }
}

/** Label manusia untuk kategori (untuk tampilan). */
export function labelKategori(kategori: LogKategori): string {
  if (kategori === "Semua") return "Semua";
  if (kategori === "AUTH") return "Login / Auth";
  if (kategori === "BMN") return "BMN / Aset";
  if (kategori === "Berita Acara") return "Berita Acara";
  return kategori;
}

/**
 * Status aktivitas (Berhasil/Gagal) diterminasi dari `detail`.
 * Log backend tidak menyimpan kolom status eksplisit; bila detail
 * menyebut kegagalan, tandai Gagal, selain itu Berhasil.
 */
export function statusLog(detail: string): "Berhasil" | "Gagal" {
  const d = detail.toLowerCase();
  if (/gagal|error|ditolak|ditolak|gagal|invalid|denied|failed|penolakan/.test(d)) {
    return "Gagal";
  }
  return "Berhasil";
}

/** Varian Badge untuk status. */
export function statusBadgeVariant(
  status: "Berhasil" | "Gagal"
): "success" | "danger" {
  return status === "Berhasil" ? "success" : "danger";
}

/** Kategori → label aksi ramah (mis. "UPDATE" → "Perbarui"). */
export function labelAksi(aksi: string): string {
  const map: Record<string, string> = {
    LOGIN: "Masuk (Login)",
    LOGOUT: "Keluar (Logout)",
    INSERT: "Buat Baru",
    UPDATE: "Perbarui",
    DELETE: "Hapus",
    EXPORT: "Ekspor",
    SETOR_CHECKLIST: "Setor Checklist",
    UPDATE_CHECKLIST: "Perbarui Checklist",
    UPDATE_LOGBOOK: "Perbarui Logbook",
    UPDATE_JURNAL_SIAGA: "Perbarui Jurnal Siaga",
    ABSENSI_SIAGA: "Absensi Siaga",
    PEMANASAN_RIB: "Pemanasan RIB",
    AUTH: "Autentikasi",
  };
  return map[aksi] ?? aksi;
}

export interface LogMetadata {
  /** Endpoint/URL logis yang diakses (di-terjemahkan dari target). */
  endpoint: string;
  /** Modul asal data (label). */
  modul: string;
}

/** Endpoint logis & modul berdasarkan `target`. */
export function metadataLog(
  log: Pick<LogAktivitasMapped, "aksi" | "target">
): LogMetadata {
  const t = log.target.toLowerCase();
  let modul = log.target;
  let endpoint = `/api/${t.replace(/\s+/g, "-")}`;

  if (/berita.acara/.test(t)) {
    modul = "Berita Acara";
    endpoint = "/api/berita-acara";
  } else if (/checklist/.test(t)) {
    modul = "Checklist";
    endpoint = "/api/checklist";
  } else if (/logbook|jurnal|absensi|peamanan/.test(t)) {
    modul = "Logbook & Jurnal";
    endpoint = "/api/logbook";
  } else if (/aset|bmn|armada|maintenance|riwayat_aset/.test(t)) {
    modul = "Master Data BMN";
    endpoint = "/api/asets";
  } else if (/pengguna|users|account|profil|password/.test(t)) {
    modul = "Kelola Pengguna";
    endpoint = "/api/pengguna";
  } else if (/login|logout|auth|sesi/.test(t)) {
    modul = "Autentikasi";
    endpoint = "/api/auth";
  } else if (/laporan|export|cetak|analisis/.test(t)) {
    modul = "Laporan & Analisis";
    endpoint = "/api/laporan";
  } else {
    modul = "Sistem";
    endpoint = `/api/${t.replace(/\s+/g, "-") || "sistem"}`;
  }
  return { modul, endpoint };
}

export interface PayloadDetail {
  /** Payload JSON (objek/array) bila `detail` memuat JSON valid, selain itu null. */
  json: Record<string, unknown> | unknown[] | null;
  /** Teks mentah setelah di-trim (fallback tampilan). */
  raw: string;
}

/**
 * Parse `detail` log menjadi payload JSON rapi bila ada tanda kurung
 * JSON di dalamnya; selain itu kembalikan teks polos. Dipakai halaman
 * detail untuk menampilkan "Perubahan Data".
 */
export function payloadDetail(detail: string): PayloadDetail {
  const trimmed = detail.trim();
  // Coba ambil segmen JSON pertama {…} atau […] bila ada.
  const brace = trimmed.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
  if (brace) {
    try {
      const parsed = JSON.parse(brace[0]);
      if (
        parsed !== null &&
        (typeof parsed === "object" || Array.isArray(parsed))
      ) {
        return {
          json: parsed as Record<string, unknown> | unknown[],
          raw: brace[0],
        };
      }
    } catch {
      // bukan JSON valid — kembalikan teks polos
    }
  }
  return { json: null, raw: trimmed };
}

export { roleLabels } from "@/config/navigation";
export type { UserRole };
