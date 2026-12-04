/**
 * Client Activity Logger — pencatat aktivitas CRUD otomatis di sisi browser.
 *
 * Dipakai oleh fungsi tulis di `db-writes.ts` (dan form/halaman lain) agar
 * setiap CREATE / UPDATE / DELETE tercatat ke `activity_log` TANPA harus
 * menulis string detail secara manual di setiap controller.
 *
 * Aktor (NIP) otomatis diambil dari `localStorage.userNip` — yang disimpan
 * saat login. Pemanggil cukup menyediakan target + before/after; NIP tidak
 * perlu diteruskan.
 *
 * Catatan: kolom `detail` disusunkan lewat `buildLogDetail` (ringkasan +
 * payload JSON sebelum/sesudah) agar halaman `/admin/log-aktivitas` &
 * detailnya dapat menampilkan perbandingan data.
 */

import { getSupabaseBrowserClient } from "@/lib/supabase";
import { buildLogDetail, type LogAksi, type LogDetailPayload } from "@/components/shared/log-aktivitas";

/**
 * Ambil NIP aktor yang sedang login (dari localStorage).
 * NIP disimpan saat login — lihat `login/page.tsx`.
 */
export function currentActorNip(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem("userNip") || null;
  } catch {
    return null;
  }
}

interface LogOpts {
  /** Payload terstruktur (before/after/id/catatan). */
  payload: LogDetailPayload;
  /** Status opsional — bila "Gagal", dicatet ke `catatan` agar
   *  `statusLog()` halaman detail mengenali. Default "Berhasil". */
  status?: "Berhasil" | "Gagal";
}

/**
 * Tulis satu baris `activity_log`.
 * - Aktor (user_id) otomatis dari `localStorage.userNip`.
 * - `detail` disusunkan `buildLogDetail` + catatan status bila Gagal.
 *
 * Tidak melempar error: kegagalan pencatatan log tidak boleh
 * mengganggu operasi utama (CRUD) — hanya dicatat ke console.
 */
export async function logActivity(opts: LogOpts): Promise<void> {
  const { payload, status = "Berhasil" } = opts;
  const supa = getSupabaseBrowserClient();

  // Bila status Gagal, tambahkan penanda ke catatan agar statusLog()
  // halaman detail mengenali kegagalan.
  const payloadDenganStatus: LogDetailPayload =
    status === "Gagal" && payload.catatan
      ? { ...payload, catatan: `Gagal: ${payload.catatan}` }
      : status === "Gagal"
        ? { ...payload, catatan: "Gagal" }
        : payload;

  const detail = buildLogDetail(payloadDenganStatus);
  const user_id = currentActorNip();

  const { error } = await supa.from("activity_log").insert({
    id: crypto.randomUUID(),
    user_id,
    aksi: payload.aksi,
    target: payload.target,
    detail,
    tanggal: new Date().toISOString(),
  } as never);

  if (error) {
    console.error("Gagal mencatat log aktivitas:", error);
  }
}

// ─── Helper ber-tipe per jenis aksi (ergonomis, tanpa komposisi manual) ───

/** Catat CREATE (data baru). */
export function logCreate(
  target: string,
  opts: { after?: unknown | null; recordId?: string; catatan?: string; status?: "Berhasil" | "Gagal" }
): Promise<void> {
  return logActivity({
    payload: { aksi: "CREATE", target, after: opts.after ?? null, recordId: opts.recordId, catatan: opts.catatan },
    status: opts.status,
  });
}

/** Catat UPDATE (perubahan data). */
export function logUpdate(
  target: string,
  opts: { before?: unknown | null; after?: unknown | null; recordId?: string; catatan?: string; status?: "Berhasil" | "Gagal" }
): Promise<void> {
  return logActivity({
    payload: {
      aksi: "UPDATE",
      target,
      before: opts.before ?? null,
      after: opts.after ?? null,
      recordId: opts.recordId,
      catatan: opts.catatan,
    },
    status: opts.status,
  });
}

/** Catat DELETE (penghapusan data). */
export function logDelete(
  target: string,
  opts: { before?: unknown | null; recordId?: string; catatan?: string; status?: "Berhasil" | "Gagal" }
): Promise<void> {
  return logActivity({
    payload: {
      aksi: "DELETE",
      target,
      before: opts.before ?? null,
      recordId: opts.recordId,
      catatan: opts.catatan,
    },
    status: opts.status,
  });
}

/** Catat LOGIN (sukses/gagal). */
export async function logLogin(
  nip: string | null,
  sukses: boolean,
  catatan?: string
): Promise<void> {
  // Untuk LOGIN kita perlu menyetel user_id eksplisit (bukan dari localStorage
  // yang mungkin belum terisi saat login gagal).
  const supa = getSupabaseBrowserClient();
  const aksi: LogAksi = sukses ? "LOGIN" : "FAILED_LOGIN";
  const detail = buildLogDetail({
    aksi,
    target: "auth",
    catatan: `${sukses ? "Login berhasil" : "Login gagal"}${nip ? ` untuk NIP ${nip}` : ""}${catatan ? ` — ${catatan}` : ""}`,
  });

  const { error } = await supa
    .from("activity_log")
    .insert({
      id: crypto.randomUUID(),
      user_id: nip,
      aksi,
      target: "auth",
      detail,
      tanggal: new Date().toISOString(),
    } as never);
  if (error) console.error("Gagal mencatat log login:", error);
}
