/**
 * Supabase data hooks untuk semua halaman master data.
 *
 * - **Sumber data**: Supabase (anon key, session via @supabase/ssr) → RLS
 *   menentukan baris yang terlihat per role.
 * - **Error**: TIDAK ada fallback mock — halaman menampilkan state error
 *   (skeleton saat loading, kartu error + tombol coba lagi saat gagal).
 * - Mapping snake_case → camelCase ada di `supabase-mock-mapper.ts`.
 * - Identitas user memakai **NIP (text)**; FK `public.users(nip)`.
 */

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { invalidateTables, queryKeys, type TableName } from "@/lib/query-client";
import { useQueryScope } from "@/components/shared/query-provider";
import type {
  AsetRow,
  RiwayatAsetRow,
  LogbookPerjalananRow,
  ChecklistHarianRow,
  EwsTicketRow,
  NotificationRow,
  ActivityLogRow,
  RiwayatOperasiRow,
  BeritaAcaraRow,
  AntreanVerifikasiRow,
  ChecklistTemplateRow,
  ChecklistItemRow,
  UserRow,
  PengisianBbmRow,
  CatatanPerbaikanRow,
} from "@/types/supabase";
import {
  mapAsets,
  mapLogbooks,
  mapChecklists,
  mapEwsTickets,
  mapNotifications,
  mapActivityLog,
  mapRiwayatOperasi,
  mapBeritaAcara,
  mapAntreanVerifikasi,
  mapChecklistTemplates,
  mapPengisianBBM,
  mapCatatanPerbaikan,
  type AsetMapped,
  type LogbookMapped,
  type ChecklistMapped,
  type EwsTicketMapped,
  type NotifikasiMapped,
  type LogAktivitasMapped,
  type RiwayatOperasiMapped,
  type BeritaAcaraMapped,
  type AntreanVerifikasiMapped,
  type ChecklistTemplateMapped,
  type PengisianBbmMapped,
  type CatatanPerbaikanMapped,
} from "@/components/shared/supabase-mock-mapper";

export interface SupabaseQueryResult<M> {
  data: M[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

interface UrutanKolom {
  col: string;
  ascending?: boolean;
}

/** Tipe user Supabase yang dipakai halaman admin/pimpinan. */
export interface UserInfo {
  id: string;
  nip: string;
  nama: string;
  email: string;
  role: string;
  aktif: boolean;
}

function mapUser(r: UserRow): UserInfo {
  return {
    id: r.id,
    nip: r.nip ?? "",
    nama: r.nama,
    email: r.email,
    role: r.role,
    aktif: r.aktif,
  };
}

/**
 * Kolom ringkasan `berita_acara` untuk daftar, badge, kartu PJ, dan audit:
 * sengaja mengecualikan `foto_bukti` (JSONB base64) agar halaman daftar tidak
 * mengunduh seluruh foto bukti. Foto diambil terpisah via `useBeritaAcaraById(id)`.
 */
export const BERITA_ACARA_LIST_COLUMNS =
  "id, tanggal, nama_aset, kode_aset, nomor, aset_id, checklist_id, tiket_id, pengaju_id, pelapor, pelapor_jabatan, pengaju_nama, pengaju_jabatan, tanggal_buat, tanggal_update, status, kendala, uraian, alasan_penolakan, keterangan";

export const BERITA_ACARA_LIST_VARIANT = `${BERITA_ACARA_LIST_COLUMNS}:tanggal_buat:desc`;

/** Kolom ringkas notifikasi Header (menghindari download field tak terpakai & membatasi jumlah baris). */
export const NOTIFICATION_LIST_COLUMNS =
  "id, judul, pesan, tipe, dibaca, tanggal";

/** Kolom pengguna yang benar-benar dipakai `mapUser()` pada daftar & pemetaan nama PJ. */
export const USERS_LIST_COLUMNS = "id, nip, nama, email, role, aktif";

/**
 * Hook generik: fetch 1 tabel + mapping dengan React Query cache.
 *
 * - Data mentah di-cache berdasarkan `[scope, table, variant]` sehingga
 *   beberapa hook yang membaca tabel sama (mis. `users` di `useSupabaseUsers`,
 *   `useKartuPenanggungJawab`, dan `useAuditKepatuhan`) otomatis berbagi 1 cache.
 * - `loading` memakai `isPending` (hanya true saat cache belum terisi sama sekali),
 *   sehingga background refetch karena Realtime/invalidasi tidak memunculkan
 *   skeleton ulang.
 */
function useSupabaseTable<T, M>(
  table: TableName,
  select: string,
  mapFn: (rows: T[]) => M[],
  orderBy?: UrutanKolom,
  limit?: number | null,
  enabled = true
): SupabaseQueryResult<M> {
  const scope = useQueryScope();
  const orderCol = orderBy?.col;
  const orderAsc = orderBy?.ascending ?? false;
  const limitSuffix = limit && limit > 0 ? `:limit:${limit}` : "";
  const variant = orderCol
    ? `${select}:${orderCol}:${orderAsc ? "asc" : "desc"}${limitSuffix}`
    : `${select}:default${limitSuffix}`;

  const query = useQuery<T[], Error>({
    queryKey: queryKeys.table(scope, table, variant),
    enabled,
    queryFn: async () => {
      const supa = getSupabaseBrowserClient();
      let builder = supa.from(table).select(select as never);
      if (orderCol) {
        builder = builder.order(orderCol, { ascending: orderAsc });
      }
      if (
        limit &&
        limit > 0 &&
        typeof (builder as unknown as { limit?: (n: number) => typeof builder }).limit ===
          "function"
      ) {
        builder = builder.limit(limit);
      }
      const { data, error: err } = await builder;
      if (err) {
        throw new Error(err.message);
      }
      return (data as unknown as T[]) ?? [];
    },
  });

  const data = useMemo(
    () => (query.data ? mapFn(query.data) : []),
    [query.data, mapFn]
  );

  const refetchFn = query.refetch;
  const refetch = useCallback(() => {
    void refetchFn();
  }, [refetchFn]);

  return {
    data,
    loading: enabled && query.isPending,
    error: query.error?.message ?? null,
    refetch,
  };
}

// ─── Hooks per domain ────────────────────────────────────────────────────────

/** Aset + seluruh riwayatnya (2 query digabung, di-cache bersama). */
export function useAsets(): SupabaseQueryResult<AsetMapped> {
  const scope = useQueryScope();
  const isAdminIT = scope.split(":")[0] === "ADMIN_IT";

  const query = useQuery<
    { asets: AsetRow[]; riwayat: RiwayatAsetRow[] },
    Error
  >({
    queryKey: queryKeys.asets(scope),
    queryFn: async () => {
      const supa = getSupabaseBrowserClient();
      const asetsQuery = isAdminIT
        ? supa.from("asets").select("*")
        : supa.from("asets").select("*").neq("status", "Dihapus");
      const [{ data: aData, error: aErr }, { data: rData }] = await Promise.all([
        asetsQuery,
        supa.from("riwayat_aset").select("*"),
      ]);
      if (aErr) {
        throw new Error(aErr.message);
      }
      return {
        asets: (aData as unknown as AsetRow[]) ?? [],
        riwayat: (rData as unknown as RiwayatAsetRow[]) ?? [],
      };
    },
  });

  const data = useMemo(() => {
    if (!query.data) return [];
    const mapped = mapAsets(query.data.asets, query.data.riwayat);
    return isAdminIT ? mapped : mapped.filter((a) => a.status !== "Dihapus");
  }, [query.data, isAdminIT]);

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

/** Aset tunggal + riwayatnya (untuk halaman detail/edit). */
export interface UseAsetByIdResult {
  data: AsetMapped | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAsetById(id: string | undefined): UseAsetByIdResult {
  const scope = useQueryScope();
  const isAdminIT = scope.split(":")[0] === "ADMIN_IT";

  const query = useQuery<
    { row: AsetRow | null; riw: RiwayatAsetRow[] },
    Error
  >({
    queryKey: queryKeys.asetById(scope, id ?? ""),
    enabled: Boolean(id),
    queryFn: async () => {
      const supa = getSupabaseBrowserClient();
      const [a, r] = await Promise.all([
        supa.from("asets").select("*").eq("id", id!).maybeSingle(),
        supa.from("riwayat_aset").select("*").eq("aset_id", id!),
      ]);
      if (a.error) {
        throw new Error(a.error.message);
      }
      return {
        row: (a.data as AsetRow | null) ?? null,
        riw: (r.data as unknown as RiwayatAsetRow[]) ?? [],
      };
    },
  });

  const data = useMemo(() => {
    if (!query.data?.row) return null;
    if (!isAdminIT && query.data.row.status === "Dihapus") return null;
    return mapAsets([query.data.row], query.data.riw)[0] ?? null;
  }, [query.data, isAdminIT]);

  const refetchFn = query.refetch;
  const refetch = useCallback(() => {
    void refetchFn();
  }, [refetchFn]);

  return {
    data,
    loading: Boolean(id) && query.isPending,
    error: query.error?.message ?? null,
    refetch,
  };
}

export function useLogbooks(): SupabaseQueryResult<LogbookMapped> {
  return useSupabaseTable<LogbookPerjalananRow, LogbookMapped>(
    "logbook_perjalanan",
    "*",
    mapLogbooks,
    { col: "tanggal_simpan", ascending: false }
  );
}

export function useChecklists(): SupabaseQueryResult<ChecklistMapped> {
  return useSupabaseTable<ChecklistHarianRow, ChecklistMapped>(
    "checklist_harian",
    "*",
    mapChecklists,
    { col: "tanggal", ascending: false }
  );
}

export function useChecklistTemplates(): SupabaseQueryResult<ChecklistTemplateMapped> {
  const scope = useQueryScope();

  const query = useQuery<
    { templates: ChecklistTemplateRow[]; items: ChecklistItemRow[] },
    Error
  >({
    queryKey: queryKeys.templates(scope),
    queryFn: async () => {
      const supa = getSupabaseBrowserClient();
      const [{ data: tData, error: tErr }, { data: iData }] = await Promise.all([
        supa.from("checklist_templates").select("*"),
        supa.from("checklist_items").select("*"),
      ]);
      if (tErr) {
        throw new Error(tErr.message);
      }
      return {
        templates: (tData as unknown as ChecklistTemplateRow[]) ?? [],
        items: (iData as unknown as ChecklistItemRow[]) ?? [],
      };
    },
  });

  const data = useMemo(
    () =>
      query.data
        ? mapChecklistTemplates(query.data.templates, query.data.items)
        : [],
    [query.data]
  );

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

export function useEwsTickets(): SupabaseQueryResult<EwsTicketMapped> {
  return useSupabaseTable<EwsTicketRow, EwsTicketMapped>(
    "ews_tickets",
    "*",
    mapEwsTickets,
    { col: "tanggal_buat", ascending: false }
  );
}

/** Riwayat pengisian BBM (tabel pendukung dashboard operator). */
export function usePengisianBBM(): SupabaseQueryResult<PengisianBbmMapped> {
  return useSupabaseTable<PengisianBbmRow, PengisianBbmMapped>(
    "pengisian_bbm",
    "*",
    mapPengisianBBM,
    { col: "tanggal", ascending: false }
  );
}

/** Catatan perbaikan sarana darat (tabel pendukung dashboard operator). */
export function useCatatanPerbaikan(): SupabaseQueryResult<CatatanPerbaikanMapped> {
  return useSupabaseTable<CatatanPerbaikanRow, CatatanPerbaikanMapped>(
    "catatan_perbaikan",
    "*",
    mapCatatanPerbaikan,
    { col: "tanggal", ascending: false }
  );
}

export function useNotifications(
  limit: number | null = 50
): SupabaseQueryResult<NotifikasiMapped> {
  return useSupabaseTable<NotificationRow, NotifikasiMapped>(
    "notifications",
    NOTIFICATION_LIST_COLUMNS,
    mapNotifications,
    { col: "tanggal", ascending: false },
    limit
  );
}

/**
 * Log aktivitas dari Supabase. Default membatasi 500 baris terbaru agar muat
 * halaman tetap cepat meski log sudah ribuan baris; kirim `null` untuk semua.
 */
export function useActivityLog(
  limit: number | null = 500
): SupabaseQueryResult<LogAktivitasMapped> {
  return useSupabaseTable<ActivityLogRow, LogAktivitasMapped>(
    "activity_log",
    "*",
    mapActivityLog,
    { col: "tanggal", ascending: false },
    limit
  );
}

export function useRiwayatOperasi(): SupabaseQueryResult<RiwayatOperasiMapped> {
  return useSupabaseTable<RiwayatOperasiRow, RiwayatOperasiMapped>(
    "riwayat_operasi",
    "*",
    mapRiwayatOperasi,
    { col: "tanggal", ascending: false }
  );
}

export function useBeritaAcara(options?: {
  enabled?: boolean;
}): SupabaseQueryResult<BeritaAcaraMapped> {
  return useSupabaseTable<BeritaAcaraRow, BeritaAcaraMapped>(
    "berita_acara",
    BERITA_ACARA_LIST_COLUMNS,
    mapBeritaAcara,
    { col: "tanggal_buat", ascending: false },
    null,
    options?.enabled ?? true
  );
}

export interface UseBeritaAcaraByIdResult {
  data: BeritaAcaraMapped | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

/** Detail 1 Berita Acara lengkap termasuk `foto_bukti`. */
export function useBeritaAcaraById(
  id: string | undefined
): UseBeritaAcaraByIdResult {
  const scope = useQueryScope();

  const query = useQuery<BeritaAcaraRow | null, Error>({
    queryKey: queryKeys.beritaAcaraById(scope, id ?? ""),
    enabled: Boolean(id),
    queryFn: async () => {
      const supa = getSupabaseBrowserClient();
      const { data, error: err } = await supa
        .from("berita_acara")
        .select("*")
        .eq("id", id!)
        .maybeSingle();
      if (err) {
        throw new Error(err.message);
      }
      return (data as unknown as BeritaAcaraRow | null) ?? null;
    },
  });

  const data = useMemo(
    () => (query.data ? (mapBeritaAcara([query.data])[0] ?? null) : null),
    [query.data]
  );

  const refetchFn = query.refetch;
  const refetch = useCallback(() => {
    void refetchFn();
  }, [refetchFn]);

  return {
    data,
    loading: Boolean(id) && query.isPending,
    error: query.error?.message ?? null,
    refetch,
  };
}

export function useAntreanVerifikasi(): SupabaseQueryResult<AntreanVerifikasiMapped> {
  return useSupabaseTable<AntreanVerifikasiRow, AntreanVerifikasiMapped>(
    "antrean_verifikasi",
    "*",
    mapAntreanVerifikasi,
    { col: "tanggal_buat", ascending: false }
  );
}

/** Hapus berita acara lewat endpoint server terverifikasi + fallback RLS client (hanya ADMIN_IT & PENGELOLA_BMN). */
export async function hapusBeritaAcara(id: string): Promise<boolean> {
  const supa = getSupabaseBrowserClient();
  let serverError: string | null = null;

  // Utamakan endpoint server (service_role + verifikasi sesi & role) agar tidak
  // tersandung policy DELETE yang belum terpasang di Supabase Live.
  if (typeof fetch === "function") {
    try {
      let accessToken: string | undefined;
      try {
        const sessionRes = await supa.auth?.getSession?.();
        accessToken = sessionRes?.data?.session?.access_token;
      } catch {
        // Abaikan bila mock/offline tidak punya auth.getSession
      }

      const res = await fetch(`/api/bmn/berita-acara/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });
      const body = (await res.json().catch(() => null)) as { error?: string } | null;

      if (res.ok) {
        await invalidateTables(["berita_acara", "activity_log"]);
        return true;
      }

      if (res.status === 403 || res.status === 400 || res.status === 404) {
        throw new Error(body?.error || "Gagal menghapus berita acara.");
      }

      serverError = body?.error || `HTTP ${res.status}`;
      // Untuk 401 / 5xx, lanjut coba jalur Supabase browser client di bawah.
    } catch (e) {
      if (e instanceof Error && e.message && !/fetch|network/i.test(e.message)) {
        throw e;
      }
    }
  }

  try {
    const { data: deleted, error } = await supa
      .from("berita_acara")
      .delete()
      .eq("id", id)
      .select("id");
    if (error) {
      console.error("[use-supabase-data] DELETE berita_acara ditolak RLS:", error.message, error.details);
      if (serverError) throw new Error(serverError);
      return false;
    }
    if (!deleted || deleted.length === 0) {
      // RLS menolak DELETE atau baris tidak terhapus di DB
      if (serverError) throw new Error(`${serverError} (dan jalur RLS browser mengembalikan 0 baris).`);
      return false;
    }
    await invalidateTables(["berita_acara", "activity_log"]);
    return true;
  } catch (e) {
    if (e instanceof Error && serverError && e.message.includes(serverError)) {
      throw e;
    }
    if (serverError) throw new Error(serverError);
    return false;
  }
}

const mapUsersList = (rows: UserRow[]) =>
  [...rows].map(mapUser).sort((a, b) => a.nama.localeCompare(b.nama));

const mapUsersRaw = (rows: UserRow[]) => rows.map(mapUser);

/** Daftar pengguna (dipakai halaman Admin IT). */
export function useSupabaseUsers(): SupabaseQueryResult<UserInfo> {
  return useSupabaseTable<UserRow, UserInfo>(
    "users",
    USERS_LIST_COLUMNS,
    mapUsersList
  );
}

// ─── KARTU PENANGGUNG JAWAB (monitor alur kerusakan → perbaikan) ───────────

export interface KartuPJ {
  /** NIP penanggung jawab (kunci unik kartu). */
  nip: string;
  /** Nama operator — dari DB users; fallback mock bila belum ada di DB. */
  nama: string;
  /** Aset yang sedang dimonitor (yang punya BA atau tiket EWS). */
  aset: {
    id: string;
    kode: string;
    nama: string;
    status: string;
    /** Merek aset (bila ada) — untuk menampilkan "nama · merek · tipe". */
    merk?: string;
    /** Tipe aset (bila ada). */
    tipe?: string;
  };
  /** Tahap alur saat ini: 0–4 (lihat `labelTahap`). */
  tahap: number;
  /** Label ramah tahap untuk kartu. */
  labelTahap: string;
  /** Warna badge tahap. */
  warnaTahap: "slate" | "blue" | "amber" | "emerald";
  /** Tiket EWS yang sedang / sudah dikerjakan (undefined bila belum ada). */
  tiket?: {
    id: string;
    judul: string;
    status: "Menunggu" | "Diproses" | "Selesai";
  };
  /** Perbaikan sudah selesai (EWS tiket status "Selesai"). */
  perbaikanSelesai: boolean;
}

export const labelTahap: Record<number, string> = {
  0: "Menunggu laporan",
  1: "Menunggu nomor surat BMN",
  2: "Menunggu keputusan KAKANSAR",
  3: "Perbaikan dikerjakan",
  4: "Perbaikan selesai",
};

export interface HasilKartuPJ {
  data: KartuPJ[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
  /**
   * Refetch khusus kartu — memanggil refetch global lalu memicu re-render
   * untuk memastikan operator melihat perubahan status tiket/BA terbaru.
   */
  refetchKartu: () => void;
}

/**
 * Kartu per penanggung jawab kendaraan: merangkai `users`, `asets`,
 * `berita_acara`, `ews_tickets` per NIP penanggung jawab, lalu menghitung
 * tahap alur kerusakan + apakah perbaikan sudah selesai.
 *
 * Hanya menampilkan PJ yang **punya alur** (BA terkait asetnya, atau tiket
 * EWS yang diarahkan ke asetnya) — aset sehat tanpa laporan tidak
 * membuat kartu.
 */
export function useKartuPenanggungJawab(): HasilKartuPJ {
  const usersQ = useSupabaseTable<UserRow, UserInfo>(
    "users",
    USERS_LIST_COLUMNS,
    mapUsersRaw
  );
  const asetsQ = useAsets();
  const baQ = useSupabaseTable<BeritaAcaraRow, BeritaAcaraMapped>(
    "berita_acara",
    BERITA_ACARA_LIST_COLUMNS,
    mapBeritaAcara,
    { col: "tanggal_buat", ascending: false }
  );
  const ewQ = useSupabaseTable<EwsTicketRow, EwsTicketMapped>(
    "ews_tickets",
    "*",
    mapEwsTickets,
    { col: "tanggal_buat", ascending: false }
  );

  const loading = usersQ.loading || asetsQ.loading || baQ.loading || ewQ.loading;
  const error = usersQ.error ?? asetsQ.error ?? baQ.error ?? ewQ.error;

  const cards = useMemo<KartuPJ[]>(() => {
    if (loading) return [];
    const usersData = usersQ.data;
    const asetsData = asetsQ.data;
    const baData = baQ.data;
    const ewData = ewQ.data;

    // Pre-indeks O(N + M) untuk menghindari filter/sort berulang di dalam loop aset.
    const asetDenganBa = new Set<string>();
    const baTerbaruByAset = new Map<string, BeritaAcaraMapped>();
    for (const b of baData) {
      if (!b.asetId) continue;
      asetDenganBa.add(b.asetId);
      if (b.status === "Draf") continue;
      const cur = baTerbaruByAset.get(b.asetId);
      if (!cur || (b.tanggalBuat ?? "").localeCompare(cur.tanggalBuat ?? "") > 0) {
        baTerbaruByAset.set(b.asetId, b);
      }
    }

    const tiketByAsetPj = new Map<string, EwsTicketMapped>();
    for (const t of ewData) {
      if (!t.asetId || !t.assignedTo) continue;
      const key = `${t.asetId}::${t.assignedTo}`;
      if (!tiketByAsetPj.has(key)) {
        tiketByAsetPj.set(key, t);
      }
    }

    const userNamaByNip = new Map<string, string>();
    for (const u of usersData) {
      if (u.nip && u.nama) {
        userNamaByNip.set(u.nip, u.nama);
      }
    }

    // Satu kartu per penanggung jawab; aset yang dimonitor = aset alurnya
    // yang memiliki tahap progres tertinggi.
    const pjMap = new Map<string, { aset: (typeof asetsData)[0]; tahap: number }>();
    for (const aset of asetsData) {
      const pj = aset.penanggungJawab;
      if (!pj) continue;

      const adaBA = asetDenganBa.has(aset.id);
      const tiketPJ = tiketByAsetPj.get(`${aset.id}::${pj}`);
      if (!adaBA && !tiketPJ) continue;

      // Tahap BA: Diserahkan→1, Diproses→2, Disetujui/Ditolak→3.
      let tahapBA = 0;
      const baAset = baTerbaruByAset.get(aset.id);
      if (baAset) {
        switch (baAset.status) {
          case "Diserahkan":
            tahapBA = 1;
            break;
          case "Diproses":
            tahapBA = 2;
            break;
          case "Disetujui":
          case "Ditolak":
            tahapBA = 3;
            break;
        }
      }

      let tahapTiket = 0;
      if (tiketPJ) tahapTiket = 3;
      if (tiketPJ?.status === "Selesai") tahapTiket = 4;

      const tahap = Math.max(tahapBA, tahapTiket);
      const prev = pjMap.get(pj);
      if (!prev || tahap > prev.tahap) {
        pjMap.set(pj, { aset, tahap });
      }
    }

    const kartu: KartuPJ[] = [];
    for (const [nip, { aset, tahap }] of pjMap) {
      const tiketPJ = tiketByAsetPj.get(`${aset.id}::${nip}`);
      const warna =
        tahap === 0 ? "slate" : tahap === 4 ? "emerald" : tahap === 3 ? "amber" : "blue";
      kartu.push({
        nip,
        nama: userNamaByNip.get(nip) ?? `NIP ${nip}`,
        aset: {
          id: aset.id,
          kode: aset.kode,
          nama: aset.nama,
          status: aset.status,
          merk: aset.merk,
          tipe: aset.tipe,
        },
        tahap,
        labelTahap: labelTahap[tahap] ?? "—",
        warnaTahap: warna,
        tiket: tiketPJ
          ? {
              id: tiketPJ.id,
              judul: tiketPJ.judul,
              status: tiketPJ.status as "Menunggu" | "Diproses" | "Selesai",
            }
          : undefined,
        perbaikanSelesai: tiketPJ?.status === "Selesai" ? true : false,
      });
    }

    // Urutan: tahap terbesar dulu (yang paling butuh perhatian di bawah),
    // lalu nama PJ naik.
    return kartu.sort((a, b) => b.tahap - a.tahap || a.nama.localeCompare(b.nama));
  }, [usersQ.data, asetsQ.data, baQ.data, ewQ.data, loading]);

  const refetch = useCallback(() => {
    usersQ.refetch();
    asetsQ.refetch();
    baQ.refetch();
    ewQ.refetch();
  }, [usersQ, asetsQ, baQ, ewQ]);

  const refetchKartu = useCallback(() => {
    refetch();
  }, [refetch]);

  return { data: cards, loading, error, refetch, refetchKartu };
}

// ─── AUDIT KEPATUHAN (penilaian bulanan — recovery tiap tanggal 1) ───────────

export interface BarisAuditKepatuhan {
  /** NIP personel. */
  personelId: string;
  nama: string;
  /** Role/ jabatan token dari DB users. */
  jabatan: string;
  /**
   * "Aset Rusak Belum Dilaporkan" PADA PERIODE TERPILIH:
   *  • Bulan berjalan → aset rusak yang masih dipegang personel (penanggung
   *    jawabnya) TANPA berita acara apa pun: unit seharusnya diserahkan ke
   *    unit service via BA, tapi ditarik terus (pelanggaran berjalan).
   *  • Bulan lampau   → aset rusak yang baru pertama kali dilaporkan lewat
   *    berita acara SETELAH bulan itu berakhir — selama bulan itu unit masih
   *    tertahan pada personel.
   */
  telatKembali: number;
  /**
   * "Checklist Belum Dilengkapi" PADA PERIODE TERPILIH — checklist miliknya (pemeriksa)
   * yang tanggalnya berada di bulan tersebut, sudah lewat, dan statusnya
   * masih "Belum Lengkap".
   */
  abaikanChecklist: number;
  /** Ringkas pelanggaran periode terpilih — untuk kartu statistik. */
  telatBulanIni: number;
  abaikanBulanIni: number;
  /**
   * 100 − bobot × pelanggaran PADA PERIODE TERPILIH saja (dipotok 0–100).
   * Karena hanya pelanggaran bulan itu yang dihitung, setiap tanggal 1 skor
   * otomatis "recovery" kembali ke 100 — pelanggaran bulan sebelumnya tidak
   * mendatangkan hukuman ke bulan baru.
   */
  skorKepatuhan: number;
  /** Kalimat singkat tiap pelanggaran — untuk kolom rincian. */
  rincian: string[];
}

/** Bobot hukuman skor per jenis pelanggaran. */
const BOBOT_TELAT_KEMBALI = 12;
const BOBOT_ABAIKAN_CHECKLIST = 8;
/** Selisih tanggal disimpan ISO "yyyy-mm-dd" → hitung selisih hari. */
const SATU_HARI_MS = 86_400_000;

const clampSkor = (n: number) => Math.max(0, Math.min(100, n));

/**
 * Ringkasan kartu statistik halaman audit — dihitung dari baris per personel
 * pada periode (bulan) terpilih.
 */
export function hitungRingkasanAudit(rows: BarisAuditKepatuhan[]): {
  totalPersonel: number;
  rataSkor: number;
  pelanggaranBulanIni: number;
} {
  const totalPersonel = rows.length;
  const rataSkor =
    totalPersonel === 0
      ? 0
      : Math.round(rows.reduce((s, r) => s + r.skorKepatuhan, 0) / totalPersonel);
  const pelanggaranBulanIni = rows.reduce(
    (s, r) => s + r.telatBulanIni + r.abaikanBulanIni,
    0
  );
  return { totalPersonel, rataSkor, pelanggaranBulanIni };
}

/** Hasil `useAuditKepatuhan` — plus daftar periode siap pakai untuk filter. */
export interface HasilAuditKepatuhan
  extends SupabaseQueryResult<BarisAuditKepatuhan> {
  /**
   * Semua periode ("yyyy-mm") yang punya jejak checklist/berita acara, plus
   * bulan berjalan. Terurut terbaru di atas — langsung jadi isi dropdown.
   */
  opsiPeriode: string[];
}

/** Nama bulan Indonesia — untuk label periode "2026-11" → "November 2026". */
const BULAN_ID = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
  "Agustus", "September", "Oktober", "November", "Desember",
];

/** "yyyy-mm" → "November 2026" — label periode untuk dropdown/kartu halaman. */
export function labelPeriode(periode: string): string {
  const nomorBulan = Number(periode.slice(5, 7)) - 1;
  const nama = BULAN_ID[nomorBulan] ?? `Bulan ${periode.slice(5, 7)}`;
  return `${nama} ${periode.slice(0, 4)}`;
}

/**
 * Audit kepatuhan otomatis per BULAN: rangkai `users` × `asets` ×
 * `checklist_harian` × `berita_acara`, lalu hitung pelanggaran per personel
 * PADA BULAN `periode` ("yyyy-mm"; kosong = bulan berjalan):
 *
 *   • Aset Rusak Belum Dilaporkan = bulan berjalan: aset rusak masih dipegang TANPA
 *                                   berita acara (unit belum "dikembalikan" ke unit
 *                                   service). Bulan lampau: aset rusak yang berita
 *                                   acaranya baru dibuat SETELAH bulan itu — selama
 *                                   bulan itu unit masih tertahan pada personel.
 *   • Checklist Belum Dilengkapi  = checklist bertanggal di bulan itu, sudah lewat,
 *                                   dan masih "Belum Lengkap".
 *
 * Skor kepatuhan bulan itu = 100 − bobot × pelanggaran bulan itu saja
 * (dipotok 0–100). Karena pelanggaran bulan lampau tidak ikut, skor otomatis
 * "recovery" setiap tanggal 1: personel mulai bulan baru dengan angka bersih,
 * pemulihan penuh bila bulan itu bersih. Pelanggaran yang masih berlangsung
 * (unit rusak masih dipegang tanpa BA) tetap tampil sebagai pelanggaran
 * berjalan pada bulan berjalan.
 *
 * Semua dari database — tidak ada seed mock.
 */
export function useAuditKepatuhan(periode?: string): HasilAuditKepatuhan {
  const usersQ = useSupabaseTable<UserRow, UserInfo>(
    "users",
    "*",
    mapUsersRaw
  );
  const asetsQ = useAsets();
  const checklistQ = useSupabaseTable<ChecklistHarianRow, ChecklistMapped>(
    "checklist_harian",
    "*",
    mapChecklists,
    { col: "tanggal", ascending: false }
  );
  const baQ = useSupabaseTable<BeritaAcaraRow, BeritaAcaraMapped>(
    "berita_acara",
    BERITA_ACARA_LIST_COLUMNS,
    mapBeritaAcara,
    { col: "tanggal_buat", ascending: false }
  );

  const loading =
    usersQ.loading || asetsQ.loading || checklistQ.loading || baQ.loading;
  const error =
    usersQ.error ?? asetsQ.error ?? checklistQ.error ?? baQ.error;

  const data = useMemo<BarisAuditKepatuhan[]>(() => {
    if (loading) return [];
    const hariIni = new Date().toISOString().slice(0, 10);
    const bulanSekarang = hariIni.slice(0, 7);
    const periodeAktif = periode || bulanSekarang;
    const mulaiPeriode = `${periodeAktif}-01`;
    const sedangBerjalan = periodeAktif === bulanSekarang;
    // Akhir periode: bulan berjalan berhenti di hari ini (checklist esok tak
    // dihitung); bulan lampau sampai tanggal terakhir bulannya — format ISO
    // "yyyy-mm-dd" agar bisa dibandingkan sebagai string tanggal.
    const akhirPeriode = sedangBerjalan
      ? hariIni
      : new Date(
          Date.UTC(
            Number(periodeAktif.slice(0, 4)),
            Number(periodeAktif.slice(5, 7)),
            0
          )
        )
          .toISOString()
          .slice(0, 10);
    const dalamPeriode = (t: string) => t >= mulaiPeriode && t <= akhirPeriode;

    // BA pertama (tertua) per aset = tanggal unit mulai "diserahkan" lewat
    // berita acara — sesudah tanggal ini unit tak lagi dipegang tanpa laporan.
    const baPertamaPerAset = new Map<string, string>();
    for (const b of baQ.data) {
      const tanggalBA = b.tanggalBuat || b.tanggal;
      if (!b.asetId || !tanggalBA) continue;
      const sebelumnya = baPertamaPerAset.get(b.asetId);
      if (!sebelumnya || tanggalBA < sebelumnya)
        baPertamaPerAset.set(b.asetId, tanggalBA);
    }

    const lewatHari = (tanggal: string) =>
      Math.max(
        0,
        Math.round(
          (new Date(hariIni).getTime() - new Date(tanggal).getTime()) /
            SATU_HARI_MS
        )
      );

    const rows: BarisAuditKepatuhan[] = usersQ.data
      .filter((u) => u.aktif && u.nip)
      .map((u) => {
        const nip = u.nip;
        // 1) Aset Rusak Belum Dilaporkan — aset rusak yang masih tertahan pada periode ini.
        const asetTelat = asetsQ.data.filter((a) => {
          if (a.penanggungJawab !== nip) return false;
          if (a.kondisi !== "Rusak Ringan" && a.kondisi !== "Rusak Berat")
            return false;
          const baPertama = baPertamaPerAset.get(a.id);
          if (sedangBerjalan) {
            // Pelanggaran berjalan: sampai hari ini belum pernah diserahkan.
            return !baPertama;
          }
          // Bulan lampau: pada akhir bulan itu unit masih tertahan — berita
          // acara pemulihannya baru dibuat setelah bulan tersebut.
          return !!baPertama && baPertama > akhirPeriode;
        });
        // 2) Checklist Belum Dilengkapi — bertanggal di periode ini, lewat, belum lengkap.
        const ckLewat = checklistQ.data.filter(
          (c) =>
            c.pemeriksaId === nip &&
            c.status === "Belum Lengkap" &&
            !!c.tanggal &&
            dalamPeriode(c.tanggal) &&
            c.tanggal <= hariIni
        );
        const telat = asetTelat.length;
        const abaikan = ckLewat.length;
        const rincian: string[] = [
          ...asetTelat.map((a) => {
            const baPertama = baPertamaPerAset.get(a.id);
            return sedangBerjalan
              ? `Unit ${a.kode ? a.kode + " · " : ""}${a.nama} rusak (${a.kondisi}) — belum diserahkan lewat berita acara`
              : `Unit ${a.kode ? a.kode + " · " : ""}${a.nama} rusak (${a.kondisi}) — pada ${labelPeriode(periodeAktif)} masih tertahan, baru diserahkan lewat berita acara tanggal ${baPertama}`;
          }),
          ...ckLewat.map(
            (c) =>
              `Checklist ${c.tanggal} · ${c.unit} — lewat ${lewatHari(c.tanggal)} hari, masih Belum Lengkap`
          ),
        ];
        return {
          personelId: nip,
          nama: u.nama,
          jabatan: u.role,
          telatKembali: telat,
          abaikanChecklist: abaikan,
          // Semua pelanggaran di atas memang terjadi dalam periode terpilih.
          telatBulanIni: telat,
          abaikanBulanIni: abaikan,
          skorKepatuhan: clampSkor(
            100 -
              telat * BOBOT_TELAT_KEMBALI -
              abaikan * BOBOT_ABAIKAN_CHECKLIST
          ),
          rincian,
        };
      });

    // Skor tertinggi dulu; seri → pelanggaran sedikit dulu; seri → nama naik.
    return rows.sort(
      (a, b) =>
        b.skorKepatuhan - a.skorKepatuhan ||
        a.telatKembali +
          a.abaikanChecklist -
          (b.telatKembali + b.abaikanChecklist) ||
        a.nama.localeCompare(b.nama)
    );
    // `periode` menentukan bulan target perhitungan — wajib jadi dep.
  }, [usersQ.data, asetsQ.data, checklistQ.data, baQ.data, loading, periode]);

  // Opsi filter periode: bulan berjalan selalu ada + setiap bulan yang punya
  // jejak checklist/berita acara sampai hari ini; terbaru di atas.
  const opsiPeriode = useMemo(() => {
    const hariIni = new Date().toISOString().slice(0, 10);
    const kumpulan = new Set<string>([hariIni.slice(0, 7)]);
    for (const c of checklistQ.data)
      if (c.tanggal && c.tanggal <= hariIni)
        kumpulan.add(c.tanggal.slice(0, 7));
    for (const b of baQ.data) {
      const tanggalBA = b.tanggalBuat || b.tanggal;
      if (tanggalBA && tanggalBA <= hariIni)
        kumpulan.add(tanggalBA.slice(0, 7));
    }
    return [...kumpulan].sort().reverse();
  }, [checklistQ.data, baQ.data]);

  const refetch = useCallback(() => {
    usersQ.refetch();
    asetsQ.refetch();
    checklistQ.refetch();
    baQ.refetch();
  }, [usersQ, asetsQ, checklistQ, baQ]);

  return { data, loading, error, refetch, opsiPeriode };
}
