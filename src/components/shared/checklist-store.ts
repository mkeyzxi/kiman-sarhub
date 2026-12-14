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
import type { ChecklistHarianRow } from "@/types/supabase";
import {
  checklistHarianList,
  getChecklistHarianById,
  type ItemHasilPengecekan,
  type ChecklistHarian,
} from "@/components/shared/mock-data";

/**
 * Penyimpanan checklist harian:
 *
 * - **Tulis**: INSERT/UPDATE/DELETE ke Supabase `checklist_harian` + invalidate React Query cache.
 * - **Baca**: data Supabase (via React Query cache bersama) + tulisan sesi berjalan (in-memory).
 *
 * Bila Supabase gagal saat menulis, tulis tetap masuk in-memory supaya
 * UI tidak hangus; baca murni mengikuti database.
 */

// ── In-memory store (fallback / sesi berjalan) ──────────────────────────────
const memory: ChecklistHarian[] = [];
let memorySnapshot: ChecklistHarian[] = [];
const EMPTY_CHECKLISTS: ChecklistHarian[] = [];
const listeners = new Set<() => void>();

function emit() {
  memorySnapshot = [...memory];
  listeners.forEach((l) => l());
}

registerSessionCacheReset(() => {
  if (memory.length > 0) {
    memory.length = 0;
  }
  emit();
});

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getServerSnapshot(): ChecklistHarian[] {
  return EMPTY_CHECKLISTS;
}

function pruneMemoryChecklist(id: string): void {
  const idx = memory.findIndex((c) => c.id === id);
  if (idx !== -1) {
    memory.splice(idx, 1);
    emit();
  }
}

/**
 * ID checklist baru — berbasis waktu unik (bentuk selaras `ba-…`).
 * Tanpa menyentuh seed/DB: kalaupun memori hangus antar sesi, ID tetap
 * unik sehingga tidak menabrak primary key saat INSERT ke database.
 */
function nextChecklistId(): string {
  return `chk-${Date.now()}`;
}

export interface InputChecklist {
  tanggal: string;
  unit: string;
  jenisUnit: "Kapal" | "Mobil" | "Motor" | "Perahu";
  templateId?: string;
  /** Nama pemeriksa (PJ) — terisi otomatis dari akun yang login. */
  pemeriksa: string;
  /** NIP user pemeriksa (untuk riwayat & auto-fill berita acara). */
  pemeriksaId?: string;
  itemChecked: number;
  itemTotal: number;
  items: ItemHasilPengecekan[];
  catatan: string;
  /** Aset BMN terkait (untuk mengisi otomatis berita acara). */
  asetId?: string;
}

export interface ChecklistBaru {
  id: string;
  status: "Lengkap" | "Belum Lengkap";
  /** true jika berhasil di-INSERT ke Supabase; false jika hanya in-memory. */
  persisted: boolean;
  error?: string;
}

/**
 * Tambah checklist:
 * 1. INSERT ke Supabase `checklist_harian`.
 * 2. Simpan juga in-memory sebagai fallback (sekaligus untuk halaman detail
 *    yang belum ke-merge).
 *
 * Jika Supabase gagal → tetap masuk memori, dan `persisted: false`.
 */
export async function tambahChecklist(
  input: InputChecklist
): Promise<ChecklistBaru> {
  const lengkap = input.itemChecked === input.itemTotal;
  const id = nextChecklistId();
  const baru: ChecklistHarian = {
    ...input,
    id,
    status: lengkap ? "Lengkap" : "Belum Lengkap",
  };
  memory.unshift(baru);
  emit();

  // INSERT ke Supabase
  let persisted = false;
  let error: string | undefined;
  try {
    const supa = getSupabaseBrowserClient();
    const { error: err } = await supa.from("checklist_harian").insert({
      id,
      tanggal: baru.tanggal,
      unit: baru.unit,
      jenis_unit: baru.jenisUnit,
      template_id: baru.templateId ?? null,
      pemeriksa: baru.pemeriksa,
      pemeriksa_id: baru.pemeriksaId ?? null,
      aset_id: baru.asetId ?? null,
      status: baru.status,
      item_checked: baru.itemChecked,
      item_total: baru.itemTotal,
      items: baru.items,
      catatan: baru.catatan,
    });
    if (err) {
      error = err.message;
      persisted = false;
      // Tampilkan error yang jelas — jangan sunyi
      if (err.message?.includes("PRO FEATURE") || err.code === "409") {
        // RLS policy error — tampilkan di console dan tetap lanjut dengan in-memory
        console.error("[checklist-store] RLS/INSERT error:", err.message, err.details);
      }
    } else {
      persisted = true;
      await invalidateTable("checklist_harian");
      pruneMemoryChecklist(id);
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Gagal simpan ke Supabase";
    persisted = false;
    console.error("[checklist-store] INSERT exception:", e);
  }

  return { id, status: baru.status, persisted, error };
}

/**
 * Ambil satu checklist berdasarkan ID — gabungan mock seed, in-memory,
 * dan (opsional) Supabase.
 */
export function ambilChecklist(
  id: string
): (typeof checklistHarianList)[number] | undefined {
  // Data seed
  const seed = getChecklistHarianById(id);
  if (seed) return seed;

  // Data yang baru disimpan sesi ini
  const sesi = memory.find((c) => c.id === id);
  return sesi;
}

/**
 * Ambil satu checklist berdasarkan ID dari Supabase (async).
 * Dipakai pre-fill draft saat user melanjutkan dari sesi lain.
 */
export async function ambilChecklistDariDb(
  id: string
): Promise<ChecklistHarian | null> {
  const local = ambilChecklist(id);
  if (local) return local;
  try {
    const supa = getSupabaseBrowserClient();
    const { data, error: err } = await supa
      .from("checklist_harian")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (err || !data) return null;
    return {
      id: data.id,
      tanggal: data.tanggal,
      unit: data.unit,
      jenisUnit: data.jenis_unit as ChecklistHarian["jenisUnit"],
      templateId: data.template_id ?? undefined,
      pemeriksa: data.pemeriksa,
      pemeriksaId: data.pemeriksa_id ?? undefined,
      asetId: data.aset_id ?? undefined,
      status: data.status as ChecklistHarian["status"],
      itemChecked: data.item_checked,
      itemTotal: data.item_total,
      items: (data.items as ItemHasilPengecekan[]) ?? [],
      catatan: data.catatan,
    };
  } catch (e) {
    console.error("[checklist-store] ambilChecklistDariDb:", e);
    return null;
  }
}

/**
 * Update draft checklist yang sudah ada (lanjutan pengisian).
 * Mengganti item, status, itemChecked, itemTotal, dan catatan di Supabase.
 */
export async function updateChecklistDraft(
  id: string,
  patch: {
    itemChecked: number;
    itemTotal: number;
    items: ItemHasilPengecekan[];
    catatan: string;
  }
): Promise<ChecklistBaru> {
  const lengkap = patch.itemChecked === patch.itemTotal;
  const status: ChecklistHarian["status"] = lengkap ? "Lengkap" : "Belum Lengkap";

  // Update in-memory dulu
  const existing = memory.find((c) => c.id === id);
  if (existing) {
    existing.itemChecked = patch.itemChecked;
    existing.itemTotal = patch.itemTotal;
    existing.items = patch.items;
    existing.catatan = patch.catatan;
    existing.status = status;
  } else {
    // Fallback: jika belum di memori, buat entri baru (data lengkap dari patch)
    memory.push({
      id,
      tanggal: "",
      unit: "",
      jenisUnit: "Kapal",
      status,
      itemChecked: patch.itemChecked,
      itemTotal: patch.itemTotal,
      items: patch.items,
      catatan: patch.catatan,
      pemeriksa: "",
    });
  }
  emit();

  // UPDATE ke Supabase
  let persisted = false;
  let error: string | undefined;
  try {
    const supa = getSupabaseBrowserClient();
    const { error: err } = await supa
      .from("checklist_harian")
      .update({
        status,
        item_checked: patch.itemChecked,
        item_total: patch.itemTotal,
        items: patch.items,
        catatan: patch.catatan,
      })
      .eq("id", id);
    if (err) {
      error = err.message;
      persisted = false;
      console.error("[checklist-store] UPDATE draft error:", err.message, err.details);
    } else {
      persisted = true;
      await invalidateTable("checklist_harian");
      pruneMemoryChecklist(id);
    }
  } catch (e) {
    error = e instanceof Error ? e.message : "Gagal update draft ke Supabase";
    persisted = false;
    console.error("[checklist-store] UPDATE draft exception:", e);
  }

  return { id, status, persisted, error };
}

// ── HAPUS (manajemen Admin IT) ───────────────────────────────────────────────

/**
 * Hapus checklist dari in-memory + Supabase (manajemen Admin IT).
 *
 * Hak hapus ada pada role ADMIN_IT (UI menahan aksi ini di tabel checklist;
 * sisi RLS database juga hanya memberi izin delete ke `boleh_tulis_aset()`,
 * yaitu ADMIN_IT & PENGELOLA_BMN — konsisten dengan alur logbook).
 *
 * Bila Supabase menolak (mis. RLS) maka baris in-memory dikembalikan —
 * UI tetap konsisten dengan isi database.
 *
 * @returns `true` bila penghapusan berhasil (termasuk hanya in-memory
 * ketika offline), `false` bila ditolak database.
 */
export async function hapusChecklist(id: string): Promise<boolean> {
  const adaInMemory = memory.some((c) => c.id === id);
  // Simpan item yang dihapus + index-nya agar bisa rollback bila DB menolak.
  // `memory` adalah const array — tidak boleh di-reassign, jadi pakai splice.
  const indexToDelete = memory.findIndex((c) => c.id === id);
  const itemTersimpan = indexToDelete !== -1 ? memory[indexToDelete] : undefined;
  if (indexToDelete !== -1) {
    memory.splice(indexToDelete, 1);
    emit();
  }

  const rollback = () => {
    if (itemTersimpan && indexToDelete !== -1) {
      memory.splice(Math.min(indexToDelete, memory.length), 0, itemTersimpan);
      emit();
    }
  };

  try {
    const supa = getSupabaseBrowserClient();
    const { data: deleted, error: err } = await supa
      .from("checklist_harian")
      .delete()
      .eq("id", id)
      .select("id");
    if (err) {
      rollback();
      console.error("[checklist-store] DELETE ditolak RLS:", err.message, err.details);
      return false;
    }
    if (!deleted || deleted.length === 0) {
      if (adaInMemory) return true;
      rollback();
      return false;
    }
    await invalidateTable("checklist_harian");
    return true;
  } catch {
    // Offline / Supabase belum dikonfigurasi — hapus in-memory saja.
    return adaInMemory;
  }
}

function mapChecklistRow(r: ChecklistHarianRow): ChecklistHarian {
  return {
    id: r.id,
    tanggal: r.tanggal,
    unit: r.unit,
    jenisUnit: r.jenis_unit as "Kapal" | "Mobil" | "Motor" | "Perahu",
    templateId: r.template_id ?? undefined,
    pemeriksa: r.pemeriksa,
    pemeriksaId: r.pemeriksa_id ?? undefined,
    asetId: r.aset_id ?? undefined,
    status: r.status as "Lengkap" | "Belum Lengkap",
    itemChecked: r.item_checked,
    itemTotal: r.item_total,
    items: (r.items as ItemHasilPengecekan[]) ?? [],
    catatan: r.catatan,
  };
}

/**
 * Hook: checklist harian dari Supabase (via React Query cache bersama) +
 * in-memory overlay, digabung dengan dedup ID.
 */
export function useChecklistsCombined(): {
  data: ChecklistHarian[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const scope = useQueryScope();
  const memoryData = useSyncExternalStore(
    subscribe,
    () => memorySnapshot,
    getServerSnapshot
  );

  const query = useQuery<ChecklistHarianRow[], Error>({
    queryKey: queryKeys.table(scope, "checklist_harian", "*:tanggal:desc"),
    queryFn: async () => {
      const supa = getSupabaseBrowserClient();
      const { data, error: err } = await supa
        .from("checklist_harian")
        .select("*")
        .order("tanggal", { ascending: false });
      if (err) {
        throw new Error(err.message);
      }
      return (data as unknown as ChecklistHarianRow[]) ?? [];
    },
  });

  const supaRows = useMemo(
    () => (query.data ? query.data.map(mapChecklistRow) : []),
    [query.data]
  );

  // Gabungan: in-memory dulu (paling baru), lalu Supabase — dedup oleh id.
  const data = useMemo(() => {
    const seen = new Set<string>();
    const combined: ChecklistHarian[] = [];
    for (const c of [...memoryData, ...supaRows]) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        combined.push(c);
      }
    }
    return combined;
  }, [memoryData, supaRows]);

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
