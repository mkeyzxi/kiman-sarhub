"use client";

import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  getQueryClient,
  invalidateTable,
  queryKeys,
  registerSessionCacheReset,
} from "@/lib/query-client";
import { useQueryScope } from "@/components/shared/query-provider";
import {
  BERITA_ACARA_LIST_COLUMNS,
  BERITA_ACARA_LIST_VARIANT,
} from "@/components/shared/use-supabase-data";
import type {
  BeritaAcara,
  BarisKendala,
  StatusBeritaAcara,
} from "@/lib/domain-helpers";
import type { BeritaAcaraRow } from "@/types/supabase";

/**
 * Store berita acara di sisi klien (modul-level, seperti `ticket-store`).
 *
 * - **Tulis**: INSERT/UPDATE ke Supabase `berita_acara` + invalidate React Query cache.
 * - **Baca**: data Supabase via React Query cache bersama (`berita_acara`) +
 *   tulisan sesi berjalan (in-memory).
 */

// ── In-memory overlay & sinkronisasi untuk pembaca sinkron ──────────────────
const beritaAcaraList: BeritaAcara[] = [];
const pendingLocalIds = new Set<string>();
let lastSyncedScope = "anon:anon";

registerSessionCacheReset(() => {
  beritaAcaraList.length = 0;
  pendingLocalIds.clear();
  lastSyncedScope = "anon:anon";
});

async function fetchBeritaAcaraRows(): Promise<BeritaAcaraRow[]> {
  const supa = getSupabaseBrowserClient();
  const { data, error } = await supa
    .from("berita_acara")
    .select(BERITA_ACARA_LIST_COLUMNS)
    .order("tanggal_buat", { ascending: false });
  if (error) {
    throw new Error(error.message);
  }
  return (data as unknown as BeritaAcaraRow[]) ?? [];
}

function syncListWithRows(rows: BeritaAcaraRow[], scope: string): BeritaAcara[] {
  if (lastSyncedScope !== scope) {
    beritaAcaraList.length = 0;
    pendingLocalIds.clear();
    lastSyncedScope = scope;
  }

  const mapped = rows.map(mapDariSupabase);
  const dbIds = new Set(mapped.map((m) => m.id));

  // Pertahankan draf lokal yang belum terkonfirmasi masuk DB, dan perbarui/hapus sisanya.
  for (let i = beritaAcaraList.length - 1; i >= 0; i--) {
    const item = beritaAcaraList[i];
    if (!dbIds.has(item.id) && !pendingLocalIds.has(item.id)) {
      beritaAcaraList.splice(i, 1);
    }
  }

  for (const m of mapped) {
    pendingLocalIds.delete(m.id);
    const idx = beritaAcaraList.findIndex((b) => b.id === m.id);
    if (idx !== -1) {
      beritaAcaraList[idx] = m;
    } else {
      beritaAcaraList.push(m);
    }
  }

  return beritaAcaraList;
}

/** Gabungkan overlay lokal + cache React Query tanpa mutasi saat render. */
function daftarBeritaAcaraAktif(): BeritaAcara[] {
  const cachedRows = getQueryClient().getQueryData<BeritaAcaraRow[]>(
    queryKeys.table(lastSyncedScope, "berita_acara", BERITA_ACARA_LIST_VARIANT)
  );
  if (!cachedRows) return beritaAcaraList;

  const seen = new Set<string>();
  const combined: BeritaAcara[] = [];
  for (const b of beritaAcaraList) {
    if (pendingLocalIds.has(b.id) && !seen.has(b.id)) {
      seen.add(b.id);
      combined.push(b);
    }
  }
  for (const r of cachedRows) {
    if (!seen.has(r.id)) {
      seen.add(r.id);
      const local = beritaAcaraList.find((b) => b.id === r.id);
      combined.push(local ?? mapDariSupabase(r));
    }
  }
  return combined;
}

export function useBeritaAcara(): BeritaAcara[] {
  const scope = useQueryScope();

  const query = useQuery<BeritaAcaraRow[], Error>({
    queryKey: queryKeys.table(scope, "berita_acara", BERITA_ACARA_LIST_VARIANT),
    queryFn: fetchBeritaAcaraRows,
  });

  useEffect(() => {
    if (!query.data) return;
    syncListWithRows(query.data, scope);
    void pulihkanAsetDariChecklist();
  }, [query.data, scope]);

  return useMemo(() => {
    if (!query.data) return [];
    return query.data.map(mapDariSupabase);
  }, [query.data]);
}

/** Primitif hidrasi — memastikan cache DB terisi sebelum dibaca sinkron. */
export async function mulaiHidrasi(scope = lastSyncedScope): Promise<void> {
  try {
    const rows = await getQueryClient().ensureQueryData({
      queryKey: queryKeys.table(scope, "berita_acara", BERITA_ACARA_LIST_VARIANT),
      queryFn: fetchBeritaAcaraRows,
    });
    syncListWithRows(rows, scope);
    await pulihkanAsetDariChecklist();
  } catch {
    // Supabase belum siap — biarkan data in-memory saja.
  }
}

/**
 * Pulihkan BA yang `asetId`-nya kosong tapi punya `checklistId`.
 *
 * Latar: ada jendela race saat operator membuka halaman berita acara —
 * BA dibuat sebelum master aset selesai di-fetch, sehingga tersimpan
 * `aset_id = NULL` di database. Akibatnya:
 *  - dropdown "Pilih Aset Rusak" BMN tidak mengenali aset terkait BA,
 *  - kartu monitor operator tidak tampil (tidak ada relasi BA ↔ aset).
 *
 * Perbaikan: ambil `aset_id` dari `checklist_harian` milik BA, tulis
 * balik ke database (best-effort sesuai izin RLS) dan mutasi salinan
 * in-memory agar UI langsung melihat relasinya. Dijalankan sekali per
 * sesi bersama hidrasi; GAGAL PENULISAN tidak boleh mengganggu UI.
 */
async function pulihkanAsetDariChecklist(): Promise<void> {
  // Kandidat: BA tanpa asetId yang punya checklist merujuk aset.
  const kandidat = beritaAcaraList.filter(
    (b) => !b.asetId && !!b.checklistId && b.checklistId.length > 0
  );
  if (kandidat.length === 0) return;
  const checklistIds = Array.from(
    new Set(kandidat.map((b) => b.checklistId as string))
  );

  try {
    const supa = getSupabaseBrowserClient();
    const { data, error } = await supa
      .from("checklist_harian")
      .select("id, aset_id")
      .in("id", checklistIds);
    if (error || !data) return;

    for (const c of data as { id: string; aset_id: string | null }[]) {
      if (!c.aset_id) continue;
      const ba = beritaAcaraList.find((b) => b.checklistId === c.id);
      if (!ba) continue;
      try {
        await tulisPatchBeritaAcara(
          ba.id,
          { aset_id: c.aset_id },
          "pulihkan aset_id"
        );
        ba.asetId = c.aset_id;
      } catch {
        // RLS menolak / jaringan gagal — coba lagi pada sesi berikutnya;
        // perbaikan database permanen tersedia di
        // `scripts/perbaiki-ba-tanpa-aset.sql`.
      }
    }
  } catch {
    // Supabase offline — abaikan; hidrasi utama tetap berjalan.
  }
}

/**
 * Hubungkan berita acara ke asetnya (tulis `aset_id` + identitas aset ke
 * database dan mutasi salinan in-memory).
 *
 * Dipakai halaman berita acara operator saat master aset selesai di-fetch
 * ternyata BA yang terkait belum menyimpan relasi aset (bug historis
 * race waktu BA dibuat sebelum aset termuat) — sehingga tiket BMN dan
 * kartu monitor langsung mengenali aset tanpa menunggu sesi baru.
 */
export function setAsetBeritaAcara(
  id: string,
  asetId: string,
  namaAset?: string,
  kodeAset?: string
): void {
  const ba = beritaAcaraById(id);
  if (!ba || !asetId || ba.asetId === asetId) return;
  ba.asetId = asetId;
  if (namaAset !== undefined && namaAset) ba.namaAset = namaAset;
  if (kodeAset !== undefined && kodeAset) ba.kodeAset = kodeAset;
  ba.tanggalUpdate = new Date().toISOString().slice(0, 10);

  void persistUpdate(id, {
    aset_id: ba.asetId,
    nama_aset: ba.namaAset,
    kode_aset: ba.kodeAset,
    tanggal_update: ba.tanggalUpdate,
  });
}

/** Konversi baris berita_acara (snake_case) → bentuk aplikasi. */
function mapDariSupabase(r: BeritaAcaraRow): BeritaAcara {
  return {
    id: r.id,
    tanggal: r.tanggal,
    namaAset: r.nama_aset,
    kodeAset: r.kode_aset ?? "",
    nomor: r.nomor ?? "",
    asetId: r.aset_id ?? "",
    checklistId: r.checklist_id || undefined,
    tiketId: r.tiket_id || undefined,
    pengajuId: r.pengaju_id || undefined,
    pelapor: r.pelapor,
    pelaporJabatan: r.pelapor_jabatan,
    pengajuNama: r.pengaju_nama || undefined,
    pengajuJabatan: r.pengaju_jabatan || undefined,
    tanggalBuat: r.tanggal_buat ?? "",
    tanggalUpdate: r.tanggal_update ?? "",
    status: r.status as StatusBeritaAcara,
    kendala: Array.isArray(r.kendala) ? (r.kendala as BarisKendala[]) : [],
    fotoBukti: Array.isArray(r.foto_bukti) ? (r.foto_bukti as string[]) : [],
    uraian: r.uraian,
    alasanPenolakan: r.alasan_penolakan || undefined,
    keterangan: r.keterangan,
  };
}

/** Ambil satu berita acara berdasarkan ID. */
export function beritaAcaraById(id: string): BeritaAcara | undefined {
  return daftarBeritaAcaraAktif().find((b) => b.id === id);
}

/** Ambil berita acara berdasarkan tiket terkait (bila ada). */
export function beritaAcaraByTiket(tiketId: string): BeritaAcara | undefined {
  return daftarBeritaAcaraAktif().find((b) => b.tiketId === tiketId);
}

/** Ambil berita acara yang dibuat dari sebuah checklist. */
export function beritaAcaraByChecklist(
  checklistId: string
): BeritaAcara | undefined {
  return daftarBeritaAcaraAktif().find((b) => b.checklistId === checklistId);
}

/** Daftar berita acara milik sebuah aset. */
export function beritaAcaraByAset(asetId: string): BeritaAcara[] {
  return daftarBeritaAcaraAktif().filter((b) => b.asetId === asetId);
}

// ── Helpers Supabase ─────────────────────────────────────────────────────────

function toSupabaseRow(b: BeritaAcara) {
  return {
    id: b.id,
    tanggal: b.tanggal,
    nama_aset: b.namaAset,
    kode_aset: b.kodeAset,
    nomor: b.nomor,
    // Kolom FK (asets/ews_tickets/users) nullable — string kosong BUKAN
    // nilai FK valid dan memicu foreign_key_violation (HTTP 409) pada
    // INSERT, sehingga BA draf operator tidak pernah masuk database dan
    // Pengelola BMN tidak pernah melihatnya. Kosong → null.
    aset_id: b.asetId || null,
    checklist_id: b.checklistId || null,
    tiket_id: b.tiketId || null,
    pengaju_id: b.pengajuId || null,
    pelapor: b.pelapor,
    pelapor_jabatan: b.pelaporJabatan,
    pengaju_nama: b.pengajuNama ?? "",
    pengaju_jabatan: b.pengajuJabatan ?? "",
    tanggal_buat: b.tanggalBuat || null,
    tanggal_update: b.tanggalUpdate || null,
    status: b.status,
    kendala: b.kendala ?? null,
    foto_bukti: b.fotoBukti ?? null,
    uraian: b.uraian,
    alasan_penolakan: b.alasanPenolakan ?? "",
    keterangan: b.keterangan,
  };
}

async function persistInsert(b: BeritaAcara): Promise<void> {
  try {
    const supa = getSupabaseBrowserClient();
    const res = await supa.from("berita_acara").insert(toSupabaseRow(b));
    if (res.error) {
      // Jangan sunyi: INSERT gagal (RLS/FK/konflik) wajib terlihat.
      console.error(
        "[berita-acara] INSERT draf gagal:",
        res.error.message,
        res.error.details ?? "",
        res.error.hint ?? ""
      );
      return;
    }
    // Pertahankan `b.id` di `pendingLocalIds` sampai `syncListWithRows` benar-benar
    // menerima baris dari DB — mencegah celah hilang sesaat bila tidak ada
    // observer list aktif saat `invalidateTable` berjalan.
    await invalidateTable("berita_acara");
  } catch (e) {
    console.error("[berita-acara] INSERT draf gagal (jaringan):", e);
  }
}

/**
 * Kirim patch ke Supabase; melempar Error bila ditolak — dipakai jalur
 * yang HARUS memastikan tersimpan (serahkan BA). Pesan konsol ikut
 * dilengkapi detail untuk diagnosis cepat.
 */
async function tulisPatchBeritaAcara(
  id: string,
  patch: Record<string, unknown>,
  konteks: string
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const res = await supa
    .from("berita_acara")
    .update(patch as never)
    .eq("id", id);
  if (res.error) {
    console.error(
      `[berita-acara] ${konteks} gagal:`,
      res.error.message,
      res.error.details ?? "",
      res.error.hint ?? ""
    );
    throw new Error(`${konteks} gagal disimpan: ${res.error.message}`);
  }
  await invalidateTable("berita_acara");
}

async function persistUpdate(id: string, patch: Record<string, unknown>): Promise<void> {
  try {
    await tulisPatchBeritaAcara(id, patch, "UPDATE");
  } catch {
    // Jalur fire-and-forget (draf) — error sudah dicatat ke console.
  }
}

/**
 * Tambah berita acara baru (status "Draf") — mutasi in-memory + persist
 * fire-and-forget ke Supabase.
 *
 * SATE BUKA SATU BA PER CHECKLIST: bila checklist yang ditunjuk sudah
 * menyimpan berita acara apa pun (draf berjalan milik siapa pun, atau BA
 * yang sudah diserahkan/berproses), fungsi mengembalikan baris LAMA — bukan
 * membuat ganda. Alur tiket/BA singular per checklist, sehingga operator
 * yang membuka ulang halaman atau mengulangi pengisian tidak bisa membuat
 * duplikat saat prosesnya belum selesai.
 */
export function tambahBeritaAcaraSupabase(
  input: Omit<BeritaAcara, "id" | "status" | "tanggalBuat" | "tanggalUpdate"> & {
    pengajuId?: string;
    pengajuNama?: string;
    pengajuJabatan?: string;
    tiketId?: string;
    checklistId?: string;
  }
): BeritaAcara {
  if (input.checklistId) {
    const ada = beritaAcaraList.find(
      (b) => b.checklistId === input.checklistId
    );
    if (ada) {
      // Backfill relasi aset bila baris lama secukur itu membawa aset baru
      // yang lebih benar (BA historis tanpa aset_id).
      if (!ada.asetId && input.asetId) {
        setAsetBeritaAcara(ada.id, input.asetId);
      }
      return ada;
    }
  }
  const hariIni = new Date().toISOString().slice(0, 10);
  const ba: BeritaAcara = {
    ...input,
    id: `ba-${Date.now()}`,
    status: "Draf",
    tanggalBuat: hariIni,
    tanggalUpdate: hariIni,
  };
  pendingLocalIds.add(ba.id);
  beritaAcaraList.unshift(ba);
  // Persist ke Supabase (fire-and-forget, silent).
  void persistInsert(ba);
  return ba;
}

/**
 * Ubah status berita acara sekaligus catat keputusan — mutasi in-memory +
 * persist ke Supabase.
 */
export function ubahStatusBeritaAcaraSupabase(
  id: string,
  status: BeritaAcara["status"],
  extra: Partial<
    Pick<
      BeritaAcara,
      | "alasanPenolakan"
      | "keterangan"
      | "pengajuId"
      | "pengajuNama"
      | "pengajuJabatan"
      | "tiketId"
    >
  > = {}
): BeritaAcara | undefined {
  const ba = beritaAcaraById(id);
  if (!ba) return undefined;
  ba.status = status;
  ba.tanggalUpdate = new Date().toISOString().slice(0, 10);
  if (extra.alasanPenolakan !== undefined)
    ba.alasanPenolakan = extra.alasanPenolakan;
  if (extra.keterangan !== undefined) ba.keterangan = extra.keterangan;
  if (extra.pengajuId !== undefined) ba.pengajuId = extra.pengajuId;
  if (extra.pengajuNama !== undefined) ba.pengajuNama = extra.pengajuNama;
  if (extra.pengajuJabatan !== undefined)
    ba.pengajuJabatan = extra.pengajuJabatan;
  if (extra.tiketId !== undefined) ba.tiketId = extra.tiketId;

  void persistUpdate(id, {
    status,
    tanggal_update: ba.tanggalUpdate,
    ...(extra.alasanPenolakan !== undefined ? { alasan_penolakan: extra.alasanPenolakan } : {}),
    ...(extra.keterangan !== undefined ? { keterangan: extra.keterangan } : {}),
    ...(extra.tiketId !== undefined ? { tiket_id: extra.tiketId } : {}),
    // Pengaju ikut dipersist — diperlukan supaya RLS (pengaju = NIP sendiri)
    // dan halaman BMN/pimpinan ("Diserahkan oleh") melihat identitas PJ.
    ...(extra.pengajuId !== undefined ? { pengaju_id: extra.pengajuId } : {}),
    ...(extra.pengajuNama !== undefined ? { pengaju_nama: extra.pengajuNama } : {}),
    ...(extra.pengajuJabatan !== undefined ? { pengaju_jabatan: extra.pengajuJabatan } : {}),
  });
  return ba;
}

/**
 * Simpan isi berita acara — versi async yang di-`await` form: melempar
 * Error bila database menolak, sehingga operator melihat kegagalan
 * (bukan pesan sukses palsu).
 */
export async function simpanIsiBeritaAcaraSupabase(
  id: string,
  isi: Partial<
    Pick<
      BeritaAcara,
      "nomor" | "uraian" | "kendala" | "fotoBukti" | "namaAset" | "kodeAset"
    >
  >
): Promise<void> {
  const ba = ubahIsiBeritaAcaraSupabase(id, isi);
  if (!ba) throw new Error("Berita acara belum dibuat — buka ulang halaman.");
  await tulisPatchBeritaAcara(id, {
    ...(isi.nomor !== undefined ? { nomor: isi.nomor } : {}),
    ...(isi.uraian !== undefined ? { uraian: isi.uraian } : {}),
    ...(isi.kendala !== undefined ? { kendala: isi.kendala } : {}),
    ...(isi.fotoBukti !== undefined ? { foto_bukti: isi.fotoBukti } : {}),
    ...(isi.namaAset !== undefined ? { nama_aset: isi.namaAset } : {}),
    ...(isi.kodeAset !== undefined ? { kode_aset: isi.kodeAset } : {}),
    tanggal_update: ba.tanggalUpdate,
  }, "simpan isi");
}

/**
 * Serahkan berita acara ke Pengelola BMN — versi async yang di-`await`:
 * set status "Diserahkan" + identitas pengaju, lalu tulis ke database.
 * Melempar Error bila ditolak supaya form menampilkan kegagalannya.
 */
export async function serahkanBeritaAcaraSupabase(
  id: string,
  extra: Partial<
    Pick<
      BeritaAcara,
      "keterangan" | "pengajuId" | "pengajuNama" | "pengajuJabatan"
    >
  > = {}
): Promise<void> {
  const ba = ubahStatusBeritaAcaraSupabase(id, "Diserahkan", extra);
  if (!ba) throw new Error("Berita acara belum dibuat — buka ulang halaman.");
  await tulisPatchBeritaAcara(
    id,
    {
      status: "Diserahkan",
      tanggal_update: ba.tanggalUpdate,
      ...(extra.keterangan !== undefined ? { keterangan: extra.keterangan } : {}),
      ...(extra.pengajuId !== undefined ? { pengaju_id: extra.pengajuId } : {}),
      ...(extra.pengajuNama !== undefined ? { pengaju_nama: extra.pengajuNama } : {}),
      ...(extra.pengajuJabatan !== undefined ? { pengaju_jabatan: extra.pengajuJabatan } : {}),
    },
    "serahkan BA"
  );
}

/**
 * Terapkan patch ke salinan in-memory TANPA menulis ke Supabase — dipakai
 * halaman BMN/pimpinan SETELAH tulis database berhasil lewat `db-writes`
 * (agar UI & fungs-fungsi pembaca store langsung melihat state terbaru).
 */
export function terapkanPatchBeritaAcara(
  id: string,
  patch: Partial<BeritaAcara>
): void {
  const ba = beritaAcaraById(id);
  if (!ba) return;
  Object.assign(ba, patch);
}

/** Hapus salinan in-memory berita acara setelah penghapusan DB berhasil. */
export function hapusOverlayBeritaAcara(id: string): void {
  pendingLocalIds.delete(id);
  const idx = beritaAcaraList.findIndex((b) => b.id === id);
  if (idx !== -1) {
    beritaAcaraList.splice(idx, 1);
  }
}

/**
 * Perbarui isi berita acara (bagian yang diisi PJ) — mutasi in-memory +
 * persist ke Supabase.
 */
export function ubahIsiBeritaAcaraSupabase(
  id: string,
  isi: Partial<
    Pick<
      BeritaAcara,
      "nomor" | "uraian" | "kendala" | "fotoBukti" | "namaAset" | "kodeAset"
    >
  >
): BeritaAcara | undefined {
  const ba = beritaAcaraById(id);
  if (!ba) return undefined;
  if (isi.nomor !== undefined) ba.nomor = isi.nomor;
  if (isi.uraian !== undefined) ba.uraian = isi.uraian;
  if (isi.kendala !== undefined) ba.kendala = isi.kendala;
  if (isi.fotoBukti !== undefined) ba.fotoBukti = isi.fotoBukti;
  if (isi.namaAset !== undefined) ba.namaAset = isi.namaAset;
  if (isi.kodeAset !== undefined) ba.kodeAset = isi.kodeAset;
  ba.tanggalUpdate = new Date().toISOString().slice(0, 10);

  void persistUpdate(id, {
    ...(isi.nomor !== undefined ? { nomor: isi.nomor } : {}),
    ...(isi.uraian !== undefined ? { uraian: isi.uraian } : {}),
    ...(isi.kendala !== undefined ? { kendala: isi.kendala } : {}),
    ...(isi.fotoBukti !== undefined ? { foto_bukti: isi.fotoBukti } : {}),
    ...(isi.namaAset !== undefined ? { nama_aset: isi.namaAset } : {}),
    ...(isi.kodeAset !== undefined ? { kode_aset: isi.kodeAset } : {}),
    tanggal_update: ba.tanggalUpdate,
  });
  return ba;
}
