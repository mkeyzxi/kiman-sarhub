"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  invalidateTable,
  queryKeys,
  registerSessionCacheReset,
} from "@/lib/query-client";
import { useQueryScope } from "@/components/shared/query-provider";
import type { EwsTicketRow } from "@/types/supabase";
import { type EWSTicket, type TingkatKeparahan, type StatusTicket } from "@/lib/domain-helpers";

/**
 * Store tiket EWS:
 *
 * - **Tulis**: INSERT/UPDATE ke Supabase `ews_tickets` (Tahap 4).
 * - **Baca**: gabungan mock seed + in-memory sesi. Data Supabase di-merge
 *   oleh hook `useEwsTickets` di halaman yang membutuhkan (lihat
 *   `use-supabase-data.ts`).
 *
 * Supabase gagal/offline → tetap masuk in-memory (UI tidak hangus).
 */

let tickets: EWSTicket[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

registerSessionCacheReset(() => {
  tickets = [];
  emit();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Dipakai saat render di server / saat snapshot diambil. */
function getServerSnapshot(): EWSTicket[] {
  return [];
}

export function useTickets(): EWSTicket[] {
  return useSyncExternalStore(subscribe, () => tickets, getServerSnapshot);
}

function mapTicketRow(r: EwsTicketRow): EWSTicket {
  return {
    id: r.id,
    asetId: r.aset_id ?? "",
    judul: r.judul,
    deskripsi: r.deskripsi ?? "",
    tingkatKeparahan: (r.tingkat_keparahan ?? "Sedang") as TingkatKeparahan,
    status: (r.status ?? "Menunggu") as StatusTicket,
    tanggalBuat: r.tanggal_buat ?? "",
    tanggalUpdate: r.tanggal_update ?? "",
    assignedTo: r.assigned_to ?? "",
  };
}

/**
 * Hook: tiket dari Supabase (via React Query cache bersama) + in-memory overlay,
 * digabung dengan dedup ID sehingga overlay sesi berjalan selalu menang.
 */
export function useTicketsCombined(options?: { enabled?: boolean }): {
  data: EWSTicket[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const enabled = options?.enabled ?? true;
  const scope = useQueryScope();
  const memoryData = useSyncExternalStore(
    subscribe,
    () => tickets,
    getServerSnapshot
  );

  const query = useQuery<EwsTicketRow[], Error>({
    queryKey: queryKeys.table(scope, "ews_tickets", "*:tanggal_buat:desc"),
    enabled,
    queryFn: async () => {
      const supa = getSupabaseBrowserClient();
      const { data, error: err } = await supa
        .from("ews_tickets")
        .select("*")
        .order("tanggal_buat", { ascending: false });
      if (err) {
        throw new Error(err.message);
      }
      return (data as unknown as EwsTicketRow[]) ?? [];
    },
  });

  const supaData = useMemo(
    () => (query.data ? query.data.map(mapTicketRow) : []),
    [query.data]
  );

  // Gabungan: in-memory overlay dulu (sesi berjalan), lalu Supabase (dedup ID).
  const data = useMemo(() => {
    const seen = new Set<string>();
    const combined: EWSTicket[] = [];
    for (const t of [...memoryData, ...supaData]) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        combined.push(t);
      }
    }
    return combined;
  }, [memoryData, supaData]);

  const refetchFn = query.refetch;
  const refetch = useCallback(() => {
    void refetchFn();
  }, [refetchFn]);

  return {
    data,
    loading: query.isPending,
    error: query.error?.message ?? null,
    refetch,
  };
}

export function getTicketById(id: string): EWSTicket | undefined {
  return tickets.find((t) => t.id === id);
}

export type TicketBaru = Omit<
  EWSTicket,
  "id" | "status" | "tanggalBuat" | "tanggalUpdate"
>;

/** Mapping tiket in-memory → baris Supabase (snake_case). */
function toSupabaseRow(t: EWSTicket) {
  return {
    id: t.id,
    aset_id: t.asetId ?? null,
    judul: t.judul,
    deskripsi: t.deskripsi,
    tingkat_keparahan: t.tingkatKeparahan,
    status: t.status,
    tanggal_buat: t.tanggalBuat ?? null,
    tanggal_update: t.tanggalUpdate ?? null,
    assigned_to: t.assignedTo ?? null,
  };
}

/**
 * Hapus item dari buffer in-memory setelah DB + React Query refetch selesai
 * agar tidak muncul duplikasi atau item hilang sesaat saat transisi.
 */
function pruneMemoryTicketIfUnchanged(
  id: string,
  expectedStatus: StatusTicket,
  expectedUpdated: string
): void {
  const cur = tickets.find((x) => x.id === id);
  if (
    cur &&
    cur.status === expectedStatus &&
    cur.tanggalUpdate === expectedUpdated
  ) {
    tickets = tickets.filter((x) => x.id !== id);
    emit();
  }
}

async function persistInsert(t: EWSTicket): Promise<void> {
  try {
    const supa = getSupabaseBrowserClient();
    const res = await supa.from("ews_tickets").insert(toSupabaseRow(t));
    if (res.error) {
      // Jangan senyap: INSERT gagal (RLS/FK/konflik) wajib terlihat —
      // tiket yang gagal tersimpan membuat penyambungan BA (tiket_id FK)
      // menabrak konstraint "Referensi tidak valid".
      console.error(
        "[ews_tickets] INSERT tiket gagal:",
        res.error.message,
        res.error.details ?? "",
        res.error.hint ?? ""
      );
      return;
    }
    await invalidateTable("ews_tickets");
    pruneMemoryTicketIfUnchanged(t.id, t.status, t.tanggalUpdate);
  } catch (e) {
    console.error("[ews_tickets] INSERT tiket gagal (jaringan):", e);
  }
}

/** Susun objek tiket baru (status "Menunggu", tanggal hari ini).
 * ID di-generate berdasarkan jumlah tiket di Supabase agar tidak bentrok
 * dengan data yang sudah ada (seeding awal sudah ada ews-001 s.d. ews-006).
 */
async function buatTiketBaru(data: TicketBaru): Promise<EWSTicket> {
  const supa = getSupabaseBrowserClient();
  const { count, error } = await supa
    .from("ews_tickets")
    .select("*", { count: "exact", head: true });
  if (error) {
    // Jika gagal baca DB, jadikan fallback seperti sebelumnya
    const hariIni = new Date().toISOString().slice(0, 10);
    return {
      ...data,
      id: `ews-${String(tickets.length + 1).padStart(3, "0")}`,
      status: "Menunggu",
      tanggalBuat: hariIni,
      tanggalUpdate: hariIni,
    };
  }
  // Nomor berikutnya = count saat ini + 1, format ews-001 / ews-002 / …
  const nomorUrut = (count ?? 0) + 1;
  const hariIni = new Date().toISOString().slice(0, 10);
  return {
    ...data,
    id: `ews-${String(nomorUrut).padStart(3, "0")}`,
    status: "Menunggu",
    tanggalBuat: hariIni,
    tanggalUpdate: hariIni,
  };
}

async function persistUpdate(id: string, t: EWSTicket): Promise<void> {
  try {
    const supa = getSupabaseBrowserClient();
    const { error } = await supa
      .from("ews_tickets")
      .update({ status: t.status, tanggal_update: t.tanggalUpdate })
      .eq("id", id);
    if (!error) {
      await invalidateTable("ews_tickets");
      pruneMemoryTicketIfUnchanged(id, t.status, t.tanggalUpdate);
    }
  } catch {
    // Offline / Supabase belum dikonfigurasi — abaikan.
  }
}

export async function addTicket(data: TicketBaru): Promise<EWSTicket> {
  const tiket = await buatTiketBaru(data);
  tickets = [tiket, ...tickets];
  emit();
  // Persist ke Supabase (fire-and-forget; error dicatat ke console).
  void persistInsert(tiket);
  return tiket;
}

/**
 * Buat tiket + TULIS Supabase dengan jaminan tersimpan — versi async yang
 * di-`await` form BMN sebelum tiket disambungkan ke berita acara: bila
 * INSERT ditolak (RLS/FK), error melempar ke form dan tiket di-revert dari
 * in-memory. Tanpa ini, UPDATE `berita_acara.tiket_id` berjalan walau tiket
 * belum ada di database → FK violation ("Referensi tidak valid").
 */
export async function tambahTiketSupabase(data: TicketBaru): Promise<EWSTicket> {
  const tiket = await buatTiketBaru(data);
  tickets = [tiket, ...tickets];
  emit();
  try {
    const supa = getSupabaseBrowserClient();
    const { error } = await supa.from("ews_tickets").insert(toSupabaseRow(tiket));
    if (error) throw new Error(error.message);
    await invalidateTable("ews_tickets");
    pruneMemoryTicketIfUnchanged(tiket.id, tiket.status, tiket.tanggalUpdate);
    return tiket;
  } catch (e) {
    // Gagal tersimpan → cabut dari in-memory agar UI & penomoran jujur.
    tickets = tickets.filter((x) => x.id !== tiket.id);
    emit();
    const raw = e instanceof Error ? e.message : String(e);
    throw new Error(`Tiket gagal disimpan: ${raw}`);
  }
}

export function updateTicketStatus(id: string, status: EWSTicket["status"]): void {
  tickets = tickets.map((t) =>
    t.id === id
      ? { ...t, status, tanggalUpdate: new Date().toISOString().slice(0, 10) }
      : t
  );
  emit();
  // Persist update ke Supabase.
  const updated = tickets.find((t) => t.id === id);
  if (updated) void persistUpdate(id, updated);
}

/** Hapus tiket dari in-memory + Supabase (hanya ADMIN_IT & PENGELOLA_BMN). */
export async function hapusTiket(id: string): Promise<boolean> {
  const adaInMemory = tickets.some((t) => t.id === id);
  // Simpan tiket yang dihapus untuk rollback bila DB menolak.
  const indexToDelete = tickets.findIndex((t) => t.id === id);
  const itemTersimpan = indexToDelete !== -1 ? tickets[indexToDelete] : undefined;
  if (indexToDelete !== -1) {
    tickets = tickets.filter((t) => t.id !== id);
    emit();
  }

  const rollback = () => {
    if (itemTersimpan && indexToDelete !== -1) {
      const next = [...tickets];
      next.splice(Math.min(indexToDelete, next.length), 0, itemTersimpan);
      tickets = next;
      emit();
    }
  };

  // Utamakan endpoint server (service_role + verifikasi sesi & role) agar tidak
  // tersandung policy DELETE yang belum terpasang di Supabase Live.
  if (typeof fetch === "function") {
    try {
      const res = await fetch(`/api/bmn/maintenance/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const body = (await res.json().catch(() => null)) as { error?: string } | null;

      if (res.ok) {
        await invalidateTable("ews_tickets");
        return true;
      }

      if (res.status === 404 && adaInMemory) {
        // Tiket hanya ada di in-memory sesi ini (belum tersimpan di DB).
        return true;
      }

      if (res.status === 403 || res.status === 400 || res.status === 404) {
        rollback();
        throw new Error(body?.error || "Gagal menghapus tiket maintenance.");
      }
      // Untuk 401 / 5xx, lanjut coba jalur Supabase browser client di bawah.
    } catch (e) {
      if (e instanceof Error && e.message && !/fetch|network/i.test(e.message)) {
        // Re-throw error bisnis (403/400/404) dari blok di atas.
        if (itemTersimpan && !tickets.some((t) => t.id === id)) {
          rollback();
        }
        throw e;
      }
    }
  }

  try {
    const supa = getSupabaseBrowserClient();
    const { data: deleted, error } = await supa
      .from("ews_tickets")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) {
      rollback();
      console.error("[ticket-store] DELETE ditolak RLS:", error.message, error.details);
      return false;
    }
    if (!deleted || deleted.length === 0) {
      if (adaInMemory) {
        return true;
      }
      // RLS tanpa policy DELETE atau baris tidak terhapus di DB
      rollback();
      return false;
    }
    await invalidateTable("ews_tickets");
    return true;
  } catch {
    // Offline / Supabase belum dikonfigurasi — hanya sukses bila memang data in-memory.
    if (adaInMemory) {
      return true;
    }
    rollback();
    return false;
  }
}
