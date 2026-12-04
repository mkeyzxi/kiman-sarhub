/**
 * Server Activity Logger — pencatat aktivitas CRUD di Route Handler (API).
 *
 * Dipakai oleh route `/api/...` yang menulis ke Supabase dengan
 * `service_role` (bypass RLS). Aktor (NIP) diambil dari user terautentikasi
 * (`getAuthenticatedUser().app_metadata.nip` / `user_metadata.nip`), sehingga
 * log tetap terhubung ke NIP actor walau RLS di-bypass.
 *
 * Susunan `detail` memakai `buildLogDetail` (ringkasan + payload JSON
 * sebelum/sesudah) agar selaras dengan logger client dan halaman detail.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import { buildLogDetail, type LogAksi, type LogDetailPayload } from "@/components/shared/log-aktivitas";

/** Client service_role (bypass RLS) — dibuat lazily. */
let adminKlien: SupabaseClient<Database> | null = null;
function supaAdmin(): SupabaseClient<Database> {
  if (!adminKlien) {
    adminKlien = createClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
  }
  return adminKlien;
}

/** Ambil NIP actor dari objek user Supabase (app_metadata/user_metadata). */
export function nipDariUser(
  user:
    | {
        user_metadata?: Record<string, unknown>;
        app_metadata?: Record<string, unknown>;
      }
    | null
    | undefined
): string | null {
  if (!user) return null;
  const nip =
    (user.app_metadata?.nip as string | undefined) ??
    (user.user_metadata?.nip as string | undefined);
  return typeof nip === "string" && nip ? nip : null;
}

interface ServerLogOpts {
  payload: LogDetailPayload;
  /** NIP actor (dari user terautentikasi). null bila tidak diketahui. */
  actorNip?: string | null;
  status?: "Berhasil" | "Gagal";
}

/**
 * Tulis satu baris `activity_log` lewat service_role.
 * Tidak melempar error — kegagalan pencatatan tidak mengganggu operasi utama.
 */
export async function logActivityServer(opts: ServerLogOpts): Promise<void> {
  const { payload, actorNip = null, status = "Berhasil" } = opts;

  const payloadDenganStatus: LogDetailPayload =
    status === "Gagal"
      ? {
          ...payload,
          catatan: payload.catatan ? `Gagal: ${payload.catatan}` : "Gagal",
        }
      : payload;

  const detail = buildLogDetail(payloadDenganStatus);

  try {
    const { error } = await supaAdmin()
      .from("activity_log")
      .insert({
        id: crypto.randomUUID(),
        user_id: actorNip,
        aksi: payload.aksi as LogAksi,
        target: payload.target,
        detail,
        tanggal: new Date().toISOString(),
      } as never);
    if (error) console.error("Gagal mencatat log (server):", error);
  } catch (e) {
    console.error("Gagal mencatat log (server):", e);
  }
}

// ─── Helper ber-tipe per jenis aksi ─────────────────────────────────────────

export function logCreateServer(
  target: string,
  opts: { after?: unknown | null; recordId?: string; catatan?: string; actorNip?: string | null; status?: "Berhasil" | "Gagal" }
): Promise<void> {
  return logActivityServer({
    payload: { aksi: "CREATE", target, after: opts.after ?? null, recordId: opts.recordId, catatan: opts.catatan },
    actorNip: opts.actorNip,
    status: opts.status,
  });
}

export function logUpdateServer(
  target: string,
  opts: { before?: unknown | null; after?: unknown | null; recordId?: string; catatan?: string; actorNip?: string | null; status?: "Berhasil" | "Gagal" }
): Promise<void> {
  return logActivityServer({
    payload: {
      aksi: "UPDATE",
      target,
      before: opts.before ?? null,
      after: opts.after ?? null,
      recordId: opts.recordId,
      catatan: opts.catatan,
    },
    actorNip: opts.actorNip,
    status: opts.status,
  });
}

export function logDeleteServer(
  target: string,
  opts: { before?: unknown | null; recordId?: string; catatan?: string; actorNip?: string | null; status?: "Berhasil" | "Gagal" }
): Promise<void> {
  return logActivityServer({
    payload: {
      aksi: "DELETE",
      target,
      before: opts.before ?? null,
      recordId: opts.recordId,
      catatan: opts.catatan,
    },
    actorNip: opts.actorNip,
    status: opts.status,
  });
}
