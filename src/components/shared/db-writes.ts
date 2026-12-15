/**
 * Operasi tulis (CRUD) ke Supabase — dipakai halaman/halaman form.
 *
 * Semua fungsi melempar `Error` bila gagal, sehingga form bisa menampilkan
 * pesan kepada user (tidak ada kegagalan diam-diam).
 *
 * Semua operasi memakai anon key + session (RLS aktif) — service-role key
 * tidak pernah diekspor ke klien.
 */

import { getSupabaseBrowserClient } from "@/lib/supabase";
import { invalidateTables } from "@/lib/query-client";
import { currentActorNip } from "./activity-logger";
import type { InputAset } from "@/lib/domain-helpers";
import { nupSimpan } from "@/lib/domain-helpers";
import type {
  AsetInsert,
  AsetUpdate,
  ChecklistHarianRow,
  BeritaAcaraRow,
} from "@/types/supabase";
import type {
  StatusAset,
  StatusBeritaAcara,
  KondisiAset,
} from "@/lib/domain-helpers";

/** Helper tanggal hari ini (ISO). */
function hariIni(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Terjemahkan pesan error Supabase ke pesan ramah pengguna. */
function pesan(raw: string): string {
  if (raw.includes("PGRST202") || raw.includes("Could not find the function")) {
    return "Fungsi database khusus belum terpasang — buka Supabase Dashboard → SQL Editor → jalankan scripts/rls-policies.sql versi terbaru, lalu coba lagi.";
  }
  if (raw.includes("duplicate key") || raw.includes("unique")) {
    return "Kode atau NUP sudah terdaftar untuk data lain.";
  }
  if (raw.includes("violates foreign key constraint")) {
    return "Referensi tidak valid (user/aset/tiket tidak ditemukan di database).";
  }
  if (raw.includes("row-level security") || raw.includes("permission")) {
    return "Anda tidak punya izin melakukan aksi ini (RLS per-role aktif).";
  }
  return raw;
}

export async function insertLog(
  aksi: string,
  target: string,
  detail: string,
  nip?: string
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  // Policy RLS `log_insert` hanya mengizinkan role `authenticated`; lewati bila belum ada sesi.
  if (typeof supa.auth?.getSession === "function") {
    const sessionRes = await supa.auth.getSession().catch(() => null);
    if (!sessionRes?.data?.session) {
      return;
    }
  }
  const user_id = nip || currentActorNip() || null;
  const { error } = await supa.from("activity_log").insert({
    id: crypto.randomUUID(),
    user_id,
    aksi,
    target,
    detail,
    tanggal: new Date().toISOString(),
  } as never);
  if (error) {
    console.warn("Gagal mencatat log:", error.message || error.code || JSON.stringify(error));
  }
}

/** INSERT aset baru + entri riwayat penetapan. */
export async function insertAset(
  input: InputAset & { id: string; gambar?: string }
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const row: AsetInsert = {
    id: input.id,
    nama: input.nama,
    kode: input.kode,
    // Pad ke 6 digit register ("6" → "000006"); tampilan memakai nupTampil.
    nup: nupSimpan(input.nup) || input.nup,
    kategori: input.kategori,
    status: input.status,
    lokasi: input.lokasi,
    tanggal_penetapan: input.tanggalPenetapan,
    gambar: input.gambar ?? "",
    kondisi: input.kondisi,
    penanggung_jawab: input.penanggungJawab || null,
    keterangan: input.keterangan ?? "",
    // Kolom katalog BMN yang belum dimiliki form — diisi nilai default.
    kode_barang: "",
    merk: input.merk ?? "",
    tipe: input.tipe ?? "",
    no_stnk: "",
    no_polisi: "",
    tanggal_perolehan: input.tanggalPenetapan,
    no_psp: "",
    tanggal_psp: null,
    nilai_perolehan: 0,
    nilai_penyusutan: 0,
    nilai_buku: 0,
    umur_aset_tahun: 0,
    jumlah_foto: 0,
    status_penggunaan: "",
    kode_register: "",
    status_bmn: "",
    // Kolom opsional — tersedia setelah migrasi-nama-referensi.sql dijalankan.
    nama_referensi: input.namaReferensi ?? "",
  };
  const { error } = await supa.from("asets").insert(row);
  if (error) throw new Error(pesan(error.message));

  await insertLog("INSERT", "asets", `Aset baru: ${input.nama} (${input.kode})`);

  await insertRiwayatAset(input.id, {
    tanggal: input.tanggalPenetapan,
    aksi: "Penetapan",
    keterangan: `Aset ditetapkan sebagai BMN dengan kode ${input.kode}`,
    userId: input.penanggungJawab,
  });

  await invalidateTables(["asets", "riwayat_aset", "activity_log"]);
}

/** INSERT satu baris riwayat aset. */
export async function insertRiwayatAset(
  asetId: string,
  riwayat: {
    tanggal: string;
    aksi: string;
    keterangan: string;
    userId: string;
  }
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa.from("riwayat_aset").insert({
    aset_id: asetId,
    tanggal: riwayat.tanggal,
    aksi: riwayat.aksi,
    keterangan: riwayat.keterangan,
    user_id: riwayat.userId || null,
  });
  if (error) throw new Error(pesan(error.message));
  await invalidateTables(["riwayat_aset"]);
}

/**
 * UPDATE data master aset + (opsional) sisipkan riwayat baru.
 * @param changes kolom yang diubah (camelCase)
 * @param riwayatBaru entri riwayat tambahan
 */
export async function updateAsetRow(
  id: string,
  changes: Partial<InputAset & { gambar: string }>,
  riwayatBaru?: {
    tanggal: string;
    aksi: string;
    keterangan: string;
    userId: string;
  }
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  // Konversi camelCase → snake_case, bertipe AsetUpdate.
  const patch: AsetUpdate = {};
  if (changes.nama !== undefined) patch.nama = changes.nama;
  if (changes.kode !== undefined) patch.kode = changes.kode;
  if (changes.nup !== undefined)
    patch.nup = nupSimpan(changes.nup) || changes.nup;
  if (changes.kategori !== undefined) patch.kategori = changes.kategori;
  if (changes.status !== undefined) patch.status = changes.status;
  if (changes.lokasi !== undefined) patch.lokasi = changes.lokasi;
  if (changes.tanggalPenetapan !== undefined)
    patch.tanggal_penetapan = changes.tanggalPenetapan;
  if (changes.gambar !== undefined) patch.gambar = changes.gambar;
  if (changes.kondisi !== undefined) patch.kondisi = changes.kondisi;
  if (changes.penanggungJawab !== undefined)
    patch.penanggung_jawab = changes.penanggungJawab || null;
  if (changes.keterangan !== undefined)
    patch.keterangan = changes.keterangan ?? "";
  if (changes.merk !== undefined) patch.merk = changes.merk ?? "";
  if (changes.tipe !== undefined) patch.tipe = changes.tipe ?? "";
  // namaReferensi kosong berarti hapus nilai di DB — simpan sebagai string kosong.
  if (changes.namaReferensi !== undefined)
    patch.nama_referensi = changes.namaReferensi ?? "";

  if (Object.keys(patch).length > 0) {
    const { error } = await supa.from("asets").update(patch).eq("id", id);
    if (error) throw new Error(pesan(error.message));
    
    const keysChanged = Object.keys(patch).join(", ");
    await insertLog("UPDATE", "asets", `Aset ${id} diupdate: ${keysChanged}`, riwayatBaru?.userId);
  }
  if (riwayatBaru) {
    await insertRiwayatAset(id, riwayatBaru);
  }
  if (Object.keys(patch).length > 0 || riwayatBaru) {
    await invalidateTables(["asets", "riwayat_aset", "activity_log"]);
  }
}

/** Ubah status aset + catat riwayat (dipakai aksi keputusan). */
export async function updateAsetStatus(
  id: string,
  status: StatusAset,
  nip: string,
  keterangan: string,
  aksi: string = "Selesai Digunakan",
  kondisi?: KondisiAset
): Promise<void> {
  // Kondisi fisik ikut diperbarui bila diberi tahu — halaman detail aset
  // menampilkan `kondisi`, bukan `status`, jadi keduanya harus senada.
  await updateAsetRow(
    id,
    kondisi ? { status, kondisi } : { status },
    { tanggal: hariIni(), aksi, keterangan, userId: nip }
  );
}

/**
 * Hapus aset dari master BMN (hanya ADMIN_IT & PENGELOLA_BMN).
 * Melakukan soft delete dengan mengubah status menjadi "Dihapus"
 * dan menambahkan keterangan, atau bisa dilakukan hard delete
 * tergantung kebutuhan RLS policy.
 */
export async function hapusAset(id: string, nip: string, keterangan?: string): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa
    .from("asets")
    .update({
      status: "Dihapus",
      keterangan: keterangan || "Dihapus oleh pengguna",
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("DELETE", "asets", `Aset ${id} dihapus (soft delete)`, nip);
  await invalidateTables(["asets", "activity_log"]);
}

// ─── CHECKLIST ───────────────────────────────────────────────────────────────

/** Operator menyerahkan kerusakan lewat RPC SECURITY DEFINER (RLS aman). */
export async function serahkanKerusakanAset(
  asetId: string,
  kondisi: "Rusak Ringan" | "Rusak Berat",
  keterangan: string,
  nip?: string
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa.rpc("serahkan_kerusakan_aset", {
    p_aset_id: asetId,
    p_kondisi: kondisi,
    p_keterangan: keterangan,
  });
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("UPDATE", "asets", `Kerusakan aset ${asetId} diserahkan (${kondisi})`, nip);
  await invalidateTables(["asets", "riwayat_aset", "activity_log"]);
}

/**
 * Operator PJ memulihkan aset ke status "Standby" / kondisi "Baik" setelah
 * validasi: semua item checklist sudah Baik, tidak perlu Berita Acara.
 * Lewat RPC SECURITY DEFINER (aman RLS) — hanya PJ aset atau admin boleh.
 */
export async function kembalikanAsetBaik(
  asetId: string,
  keterangan: string,
  nip?: string
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa.rpc("kembalikan_aset_baik", {
    p_aset_id: asetId,
    p_keterangan: keterangan,
  });
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("UPDATE", "asets", `Aset ${asetId} dikembalikan ke kondisi Baik`, nip);
  await invalidateTables(["asets", "riwayat_aset", "activity_log"]);
}

/** UPDATE checklist harian (mis. tandai selesai diperiksa). */
export async function updateChecklistItem(
  id: string,
  patch: {
    status?: "Lengkap" | "Belum Lengkap";
    itemChecked?: number;
    itemTotal?: number;
    items?: unknown;
    catatan?: string;
  },
  nip?: string
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const body: Partial<Omit<ChecklistHarianRow, "created_at">> = {};
  if (patch.status !== undefined) body.status = patch.status;
  if (patch.itemChecked !== undefined) body.item_checked = patch.itemChecked;
  if (patch.itemTotal !== undefined) body.item_total = patch.itemTotal;
  if (patch.items !== undefined) body.items = patch.items;
  if (patch.catatan !== undefined) body.catatan = patch.catatan;

  if (Object.keys(body).length === 0) return;
  const { error } = await supa.from("checklist_harian").update(body).eq("id", id);
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("UPDATE", "checklist_harian", `Checklist ${id} diperbarui`, nip);
  await invalidateTables(["checklist_harian", "activity_log"]);
}

// ─── BERITA ACARA ────────────────────────────────────────────────────────────

/** INSERT berita acara baru (status Draf) dari alur checklist. */
export async function insertBeritaAcara(input: {
  id: string;
  tanggal: string;
  namaAset: string;
  kodeAset: string;
  nomor?: string;
  asetId?: string;
  checklistId?: string;
  tiketId?: string;
  pengajuId?: string;
  pengajuNama?: string;
  pengajuJabatan?: string;
  pelapor: string;
  pelaporJabatan: string;
  uraian: string;
  kendala?: unknown;
  fotoBukti?: unknown;
  keterangan?: string;
}): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const row: Omit<BeritaAcaraRow, "created_at"> = {
    id: input.id,
    tanggal: input.tanggal,
    nama_aset: input.namaAset,
    kode_aset: input.kodeAset,
    nomor: input.nomor ?? "",
    aset_id: input.asetId ?? null,
    checklist_id: input.checklistId ?? "",
    tiket_id: input.tiketId ?? null,
    pengaju_id: input.pengajuId ?? null,
    pengaju_nama: input.pengajuNama ?? "",
    pengaju_jabatan: input.pengajuJabatan ?? "",
    pelapor: input.pelapor,
    pelapor_jabatan: input.pelaporJabatan,
    tanggal_buat: input.tanggal,
    tanggal_update: input.tanggal,
    status: "Draf",
    kendala: input.kendala ?? [],
    foto_bukti: input.fotoBukti ?? [],
    uraian: input.uraian,
    alasan_penolakan: "",
    keterangan: input.keterangan ?? "",
  };
  const { error } = await supa.from("berita_acara").insert(row);
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("INSERT", "berita_acara", `Berita Acara baru: ${input.namaAset}`, input.pengajuId);
  await invalidateTables(["berita_acara", "activity_log"]);
}

/** UPDATE status berita acara (Diserahkan / Disetujui / Ditolak dst.). */
export async function updateBeritaAcaraStatus(
  id: string,
  status: StatusBeritaAcara,
  extra: {
    alasanPenolakan?: string;
    keterangan?: string;
    tiketId?: string;
    nip?: string;
  } = {}
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const patch: Partial<Omit<BeritaAcaraRow, "created_at">> = {
    status,
    tanggal_update: hariIni(),
  };
  if (extra.alasanPenolakan !== undefined)
    patch.alasan_penolakan = extra.alasanPenolakan;
  if (extra.keterangan !== undefined) patch.keterangan = extra.keterangan;
  if (extra.tiketId !== undefined) patch.tiket_id = extra.tiketId;

  const { error } = await supa.from("berita_acara").update(patch).eq("id", id);
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("UPDATE", "berita_acara", `Berita Acara ${id} status menjadi ${status}`, extra.nip);
  await invalidateTables(["berita_acara", "activity_log"]);
}

/** UPDATE isi berita acara (nomor, uraian, kendala, foto). */
export async function updateBeritaAcaraIsi(
  id: string,
  isi: {
    nomor?: string;
    uraian?: string;
    kendala?: unknown;
    fotoBukti?: unknown;
    namaAset?: string;
    kodeAset?: string;
    nip?: string;
  }
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const patch: Partial<Omit<BeritaAcaraRow, "created_at">> = {
    tanggal_update: hariIni(),
  };
  if (isi.nomor !== undefined) patch.nomor = isi.nomor;
  if (isi.uraian !== undefined) patch.uraian = isi.uraian;
  if (isi.kendala !== undefined) patch.kendala = isi.kendala;
  if (isi.fotoBukti !== undefined) patch.foto_bukti = isi.fotoBukti;
  if (isi.namaAset !== undefined) patch.nama_aset = isi.namaAset;
  if (isi.kodeAset !== undefined) patch.kode_aset = isi.kodeAset;

  const { error } = await supa.from("berita_acara").update(patch).eq("id", id);
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("UPDATE", "berita_acara", `Berita Acara ${id} isinya diperbarui`, isi.nip);
  await invalidateTables(["berita_acara", "activity_log"]);
}

/**
 * KAKANSAR memutus berita acara (acc / tolak) lewat RPC SECURITY DEFINER —
 * role KAKANSAR tidak punya izin UPDATE berita acara maupun aset langsung.
 * Setujui → BA "Disetujui" + aset "Maintenance"; Tolak → BA "Ditolak"
 * (alasan wajib). Pemanggil menunggu hasil; kesalahan dilempar ke form.
 */
export async function putuskanBeritaAcara(
  baId: string,
  setujui: boolean,
  alasan: string,
  nip?: string
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa.rpc("putuskan_berita_acara", {
    p_ba_id: baId,
    p_setujui: setujui,
    p_alasan: alasan,
  });
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("UPDATE", "berita_acara", `Berita Acara ${baId} ${setujui ? "disetujui" : "ditolak"}`, nip);
  await invalidateTables(["berita_acara", "asets", "riwayat_aset", "activity_log"]);
}

/**
 * Pengelola BMN (atau PJ pelaksana tiket) memutus tiket maintenance lewat
 * RPC SECURITY DEFINER — operator pelaksana tidak punya izin UPDATE aset
 * langsung, tetapi berhak memutus tiket yang diarahkan ke NIP-nya.
 * Selesai → tiket "Selesai" + aset kembali "Standby" (kondisi "Baik");
 * Tolak → tiket "Selesai" + aset kembali ke status rusaknya sesuai kondisi.
 */
export async function putuskanTiketMaintenance(
  tiketId: string,
  selesai: boolean,
  keterangan = "",
  nip?: string
): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa.rpc("putuskan_tiket_maintenance", {
    p_tiket_id: tiketId,
    p_selesai: selesai,
    p_keterangan: keterangan,
  });
  if (error) throw new Error(pesan(error.message));
  
  await insertLog("UPDATE", "ews_tickets", `Tiket maintenance ${tiketId} ${selesai ? "diselesaikan" : "ditolak"}`, nip);
  await invalidateTables(["ews_tickets", "asets", "riwayat_aset", "activity_log"]);
}

/** Tandai satu notifikasi sebagai sudah dibaca. */
export async function markNotificationRead(id: string): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa
    .from("notifications")
    .update({ dibaca: true } as never)
    .eq("id", id);
  if (error) throw new Error(pesan(error.message));
  await invalidateTables(["notifications"]);
}

/** Tandai seluruh notifikasi yang belum dibaca sebagai sudah dibaca. */
export async function markAllNotificationsRead(): Promise<void> {
  const supa = getSupabaseBrowserClient();
  const { error } = await supa
    .from("notifications")
    .update({ dibaca: true } as never)
    .eq("dibaca", false);
  if (error) throw new Error(pesan(error.message));
  await invalidateTables(["notifications"]);
}
