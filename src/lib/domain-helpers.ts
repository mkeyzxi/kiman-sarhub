/**
 * Tipe domain, konstanta kanonik, dan helper murni aplikasi SIAP SAR.
 *
 * Dipisahkan dari `mock-data.ts` agar halaman produksi tidak membundle
 * ratusan KB array seed mock ke dalam client JavaScript bundle.
 */

// ─── USER & ROLE ─────────────────────────────────────────────────────────────

export type UserRole = 'ADMIN_IT' | 'PENGELOLA_BMN' | 'KAKANSAR' | 'OPERATOR_LAPANGAN' | 'AKUNTOR'

export interface User {
  id: string
  nama: string
  nip: string
  role: UserRole
  email: string
  noTelepon: string
  avatar: string
  aktif: boolean
}

// ─── ASET & STATUS ───────────────────────────────────────────────────────────

export type KategoriAset =
  | 'Mobil'
  | 'Motor'
  | 'Kapal'
  | 'Peralatan SAR'
  | 'Komunikasi'
  | 'Medis'
  | 'Dokumentasi'

/** Status operasional aset — 5 nilai aktif + 1 status soft-delete (`Dihapus`). */
export type StatusAset =
  | 'Standby'
  | 'Rusak Berat'
  | 'Rusak Ringan'
  | 'Maintenance'
  | 'Sedang digunakan'
  | 'Dihapus'

/** Daftar status aset aktif (tidak termasuk soft-delete `Dihapus`). */
export const STATUS_ASET = [
  'Standby',
  'Sedang digunakan',
  'Maintenance',
  'Rusak Ringan',
  'Rusak Berat',
] as const satisfies readonly Exclude<StatusAset, 'Dihapus'>[]

/** Variant badge untuk setiap status aset. */
export type StatusAsetBadgeVariant = 'success' | 'default' | 'warning' | 'danger' | 'outline'

/**
 * Pemetaan status aset ke warna badge. Satu-satunya sumber kebenaran —
 * jangan declare ulang di halaman, import dari sini.
 */
export const STATUS_ASET_VARIANT: Record<StatusAset, StatusAsetBadgeVariant> = {
  Standby: 'success',
  'Sedang digunakan': 'default',
  Maintenance: 'outline',
  'Rusak Ringan': 'warning',
  'Rusak Berat': 'danger',
  Dihapus: 'danger',
}

/** Status aset yang dianggap benar-benar siap operasional (tersedia & layak pakai). */
export const STATUS_ASET_STANDBY: readonly StatusAset[] = ['Standby']

export type KondisiAset = 'Baik' | 'Rusak Ringan' | 'Rusak Berat'
export type KondisiItem = 'Baik' | 'Rusak Ringan' | 'Rusak Berat'

/** Jenis armada sesuai form fisik kantor (dokumentasi_utuh.md Bagian 4). */
export type JenisArmada = 'Kapal' | 'RIB' | 'RBB' | 'Mobil' | 'Motor' | 'Lainnya'

export interface RiwayatAset {
  tanggal: string
  aksi: string
  keterangan: string
  userId: string
}

export interface Aset {
  id: string
  nama: string
  kode: string
  /** Nomor Urut Pendaftaran — angka urut 6 digit, leading nol dipertahankan. */
  nup: string
  kategori: KategoriAset
  status: StatusAset
  lokasi: string
  /** Tanggal penetapan BMN atas aset. */
  tanggalPenetapan: string
  gambar: string
  kondisi: KondisiAset
  penanggungJawab: string
  keterangan?: string
  riwayat: RiwayatAset[]
  kodeBarang?: string
  merk?: string
  tipe?: string
  noStnk?: string
  noPolisi?: string
  tanggalPerolehan?: string
  noPsp?: string
  tanggalPsp?: string
  nilaiPerolehan?: number
  nilaiPenyusutan?: number
  nilaiBuku?: number
  umurAsetTahun?: number
  jumlahFoto?: number
  statusPenggunaan?: string
  kodeRegister?: string
  statusBmn?: 'Aktif' | 'Tidak Aktif'
  namaReferensi?: string
}

/** Field aset yang dapat diisi dari form Tambah & Edit. */
export type InputAset = Pick<
  Aset,
  | 'nama'
  | 'kode'
  | 'nup'
  | 'kategori'
  | 'status'
  | 'lokasi'
  | 'tanggalPenetapan'
  | 'kondisi'
  | 'penanggungJawab'
  | 'keterangan'
  | 'merk'
  | 'tipe'
  | 'namaReferensi'
>

// ─── BERITA ACARA & TIKET ────────────────────────────────────────────────────

export type StatusBeritaAcara = 'Draf' | 'Diserahkan' | 'Diproses' | 'Disetujui' | 'Ditolak'

export const KETERANGAN_SERVICE_DEFAULT = 'Dikirim ke tempat service untuk perbaikan'

export type SifatKerusakan = 'Ringan' | 'Berat'

export interface BarisKendala {
  label: string
  merk: string
  jumlah: string
  keterangan: string
  sifat: SifatKerusakan
}

export interface BeritaAcara {
  id: string
  tanggal: string
  namaAset: string
  kodeAset: string
  nomor: string
  asetId: string
  checklistId?: string
  tiketId?: string
  pengajuId?: string
  pelapor: string
  pelaporJabatan: string
  pengajuNama?: string
  pengajuJabatan?: string
  tanggalBuat: string
  tanggalUpdate: string
  status: StatusBeritaAcara
  kendala: BarisKendala[]
  fotoBukti: string[]
  uraian: string
  alasanPenolakan?: string
  keterangan: string
}

export type TingkatKeparahan = 'Rendah' | 'Sedang' | 'Tinggi'
export type StatusTicket = 'Menunggu' | 'Diproses' | 'Selesai'

export interface EWSTicket {
  id: string
  asetId: string
  judul: string
  deskripsi: string
  tingkatKeparahan: TingkatKeparahan
  status: StatusTicket
  tanggalBuat: string
  tanggalUpdate: string
  assignedTo: string
}

// ─── CHECKLIST & LOGBOOK ─────────────────────────────────────────────────────

export interface ChecklistItem {
  id: string
  label: string
  wajib: boolean
  kondisi: KondisiItem
  keterangan: string
  isKritis?: boolean
}

export interface ChecklistKategori {
  nama: string
  items: ChecklistItem[]
}

export interface ChecklistTemplate {
  id: string
  nama: string
  kategori: KategoriAset
  periode: 'Harian' | 'Mingguan' | 'Bulanan'
  items: ChecklistItem[]
  jenisArmada: JenisArmada
  sumber?: string
}

export const BAGIAN_TEMPLATE: Record<string, ReadonlyArray<{nama: string; upto: number}>> = {
  'arm-motor-mingguan': [
    {nama: 'Bagian 1: Pemeriksaan Utama', upto: 12},
    {nama: 'Bagian 2: Kelistrikan & Perlengkapan', upto: 19},
  ],
  'arm-motor-harian': [
    {nama: 'Bagian 1: Pemeriksaan Utama', upto: 12},
    {nama: 'Bagian 2: Kelistrikan & Perlengkapan', upto: 19},
  ],
  'arm-motor-bulanan': [{nama: 'Bagian 1: Perawatan Berkala', upto: 3}],
  'arm-mobil-harian': [
    {nama: 'A. Menjungkitkan Kabin', upto: 4},
    {nama: 'B. Dalam Kabin', upto: 21},
    {nama: 'C. Keliling Kendaraan', upto: 31},
    {nama: 'D. Roda dan Ban', upto: 35},
  ],
  'arm-mobil-mingguan': [
    {nama: 'Performa / Fungsi Sistem', upto: 6},
    {nama: 'Keliling Kendaraan (Mingguan)', upto: 17},
  ],
  'arm-rib-pemeliharaan': [
    {nama: 'A. Pemanasan Mesin (Pra-Operasi)', upto: 2},
    {nama: 'B. Pengoperasian Alut', upto: 4},
    {nama: 'C. Checklist & Pemantauan Pengisian BBM', upto: 7},
    {nama: 'D. Pemeliharaan RIB', upto: 24},
  ],
  'arm-rbb-harian': [
    {nama: 'Alat Navigasi & Komunikasi', upto: 2},
    {nama: 'Persentase BBM & Endurance', upto: 4},
    {nama: 'Kecepatan Rata', upto: 5},
  ],
  'arm-kapalar-harian': [
    {nama: 'Alat Navigasi & Komunikasi', upto: 2},
    {nama: 'Persentase BBM & Endurance', upto: 4},
    {nama: 'Kecepatan Rata', upto: 5},
  ],
}

export type KondisiHasil = 'Baik' | 'Rusak Ringan' | 'Rusak Berat' | 'Belum Diperiksa'

export interface ItemHasilPengecekan {
  label: string
  wajib: boolean
  kondisi: KondisiHasil
  keterangan: string
}

export interface ChecklistHarian {
  id: string
  tanggal: string
  unit: string
  jenisUnit: 'Kapal' | 'Mobil' | 'Motor' | 'Perahu'
  templateId?: string
  pemeriksa: string
  pemeriksaId?: string
  asetId?: string
  status: 'Lengkap' | 'Belum Lengkap'
  itemChecked: number
  itemTotal: number
  items: ItemHasilPengecekan[]
  catatan: string
}

export type StatusPenggunaan =
  | 'Menunggu Penggunaan'
  | 'Sedang Digunakan'
  | 'Selesai'
  | 'SudahDiedit'

export type TahapLogbook = 'Awal' | 'Pelengkapan'

export interface LogbookPerjalanan {
  id: string
  tanggal: string
  jamBerangkat: string
  jamKembali: string
  rute: string
  tujuan: string
  kategoriUnit?: 'Kapal' | 'RBB' | 'RIB' | 'Mobil' | 'Motor'
  jenisUnit: string
  nahkoda: string
  jumlahPersonel: number
  bbmSebelum: string
  bbmSesudah: string
  bbmTambahan?: string
  enduranceAwal?: string
  enduranceAkhir?: string
  kmSebelum?: string
  kmSesudah?: string
  status: StatusPenggunaan
  catatan: string
  tanggalSimpan?: string
  tanggalLengkap?: string
  createdBy?: string
  adalahOperasi?: boolean
  jenisOperasi?: string
  riwayatOperasiId?: string
}

export const KATEGORI_ARMAPADA_LAUT = ['Kapal', 'RBB', 'RIB'] as const

export type KategoriLogbook = 'Kapal' | 'RBB' | 'RIB' | 'Mobil' | 'Motor'

export interface FormLogbook {
  tanggal: string
  jamBerangkat: string
  jamKembali: string
  rute: string
  tujuan: string
  kategoriUnit: KategoriLogbook | ''
  jenisUnit: string
  nahkoda: string
  jumlahPersonel: string
  bbmSebelum: string
  bbmSesudah: string
  bbmTambahan: string
  enduranceAwal: string
  enduranceAkhir: string
  kmSebelum: string
  kmSesudah: string
  catatan: string
  adalahOperasi: boolean
  jenisOperasi: string
  hasilOperasi: string
  keteranganOperasi: string
}

export type LogbookErrors = Partial<Record<keyof FormLogbook, string>>

// ─── READINESS STATS ─────────────────────────────────────────────────────────

export interface ReadinessStats {
  totalAset: number
  standby: number
  sedangDigunakan: number
  maintenance: number
  rusakRingan: number
  rusakBerat: number
  readinessIndex: number
  kesiapanPerKategori: {
    kategori: KategoriAset
    total: number
    standby: number
    persentase: number
  }[]
}

export function hitungReadinessStats(list: Aset[]): ReadinessStats {
  const jumlahStatus = (status: StatusAset) => list.filter((a) => a.status === status).length
  const totalAset = list.length
  const standby = jumlahStatus('Standby')
  const persen = (bagian: number, total: number) =>
    total === 0 ? 0 : Math.round((bagian / total) * 1000) / 10

  const semuaKategori: KategoriAset[] = [
    'Mobil',
    'Motor',
    'Kapal',
    'Peralatan SAR',
    'Komunikasi',
    'Medis',
    'Dokumentasi',
  ]

  return {
    totalAset,
    standby,
    sedangDigunakan: jumlahStatus('Sedang digunakan'),
    maintenance: jumlahStatus('Maintenance'),
    rusakRingan: jumlahStatus('Rusak Ringan'),
    rusakBerat: jumlahStatus('Rusak Berat'),
    readinessIndex: persen(standby, totalAset),
    kesiapanPerKategori: semuaKategori
      .map((kategori) => {
        const items = list.filter((a) => a.kategori === kategori)
        const siap = items.filter((a) => a.status === 'Standby').length
        return {
          kategori,
          total: items.length,
          standby: siap,
          persentase: persen(siap, items.length),
        }
      })
      .filter((k) => k.total > 0),
  }
}

// ─── HELPER TANGGAL, ANGKA, NUP & RUPIAH ─────────────────────────────────────

const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']

const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

const ANGKA_HURUF: Record<number, string> = {
  0: 'Nol',
  1: 'Satu',
  2: 'Dua',
  3: 'Tiga',
  4: 'Empat',
  5: 'Lima',
  6: 'Enam',
  7: 'Tujuh',
  8: 'Delapan',
  9: 'Sembilan',
  10: 'Sepuluh',
  11: 'Sebelas',
  12: 'Dua Belas',
  13: 'Tiga Belas',
  14: 'Empat Belas',
  15: 'Lima Belas',
  16: 'Enam Belas',
  17: 'Tujuh Belas',
  18: 'Delapan Belas',
  19: 'Sembilan Belas',
  20: 'Dua Puluh',
}

export function tahunTeks(tahun: number): string {
  const ribuan = Math.floor(tahun / 1000)
  const sisa = tahun % 1000
  const ratusan = Math.floor(sisa / 100)
  const puluhan = Math.floor((sisa % 100) / 10)
  const satuan = sisa % 10
  const parts: string[] = [`${ANGKA_HURUF[ribuan]} Ribu`]
  if (ratusan > 0) parts.push(`${ANGKA_HURUF[ratusan]} Ratus`)
  if (puluhan > 0) parts.push(`${ANGKA_HURUF[puluhan]} Puluh`)
  if (satuan > 0) parts.push(ANGKA_HURUF[satuan])
  return parts.join(' ')
}

export function angkaTeks(n: number): string {
  const satuan = [
    'Nol',
    'Satu',
    'Dua',
    'Tiga',
    'Empat',
    'Lima',
    'Enam',
    'Tujuh',
    'Delapan',
    'Sembilan',
  ]
  if (!Number.isFinite(n) || n < 0) return String(n)
  if (n < 10) return satuan[n]
  if (n === 10) return 'Sepuluh'
  if (n < 20) return `Sepuluh ${satuan[n - 10]}`
  const puluh = Math.floor(n / 10)
  const sisa = n % 10
  return `${satuan[puluh]} Puluh${sisa ? ` ${satuan[sisa]}` : ''}`
}

export function tanggalTeks(tanggalISO: string): {
  hari: string
  tanggal: string
  bulan: string
  tahun: string
  tahunKata: string
} | null {
  const [th, bl, hr] = tanggalISO.split('-').map(Number)
  if (!th || !bl || !hr) return null
  const d = new Date(th, bl - 1, hr)
  return {
    hari: NAMA_HARI[d.getDay()] ?? '-',
    tanggal: String(hr),
    bulan: NAMA_BULAN[bl - 1] ?? '-',
    tahun: String(th),
    tahunKata: tahunTeks(th),
  }
}

export const NUP_MAX_DIGIT = 6

export function normalizeNup(value: string): string {
  return value.replace(/\D/g, '').slice(0, NUP_MAX_DIGIT)
}

export function nupTampil(nup: string | null | undefined): string {
  if (!nup) return ''
  const digits = nup.replace(/\D/g, '')
  if (!digits) return ''
  return digits.replace(/^0+(?=\d)/, '')
}

export function nupSimpan(value: string): string {
  const digits = value.replace(/\D/g, '')
  if (!digits) return ''
  return digits.padStart(NUP_MAX_DIGIT, '0').slice(-NUP_MAX_DIGIT)
}

export function formatTanggal(tanggal: string): string {
  return new Date(tanggal).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatRupiah(nilai: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(nilai)
}

export function formatTanggalWaktu(tanggal: string): string {
  return new Date(tanggal).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function toISODate(date: Date): string {
  const tahun = date.getFullYear()
  const bulan = String(date.getMonth() + 1).padStart(2, '0')
  const hari = String(date.getDate()).padStart(2, '0')
  return `${tahun}-${bulan}-${hari}`
}

export function todayISODate(now: Date = new Date()): string {
  return toISODate(now)
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [tahun, bulan, hari] = value.split('-').map(Number)
  const date = new Date(tahun, bulan - 1, hari)
  return date.getFullYear() === tahun && date.getMonth() === bulan - 1 && date.getDate() === hari
}

// ─── HELPER ENDURANCE & LOGBOOK ──────────────────────────────────────────────

export function parseEndurance(nilai?: string): {jam: number; menit: number} | null {
  const bersih = (nilai ?? '').trim()
  if (!bersih) return null

  const cocok = /^(\d{1,3}):([0-5]\d)$/.exec(bersih)
  if (!cocok) return null

  return {jam: Number(cocok[1]), menit: Number(cocok[2])}
}

export function enduranceKeMenit(nilai?: string): number | null {
  const parsed = parseEndurance(nilai)
  return parsed === null ? null : parsed.jam * 60 + parsed.menit
}

export function formatMenit(totalMenit: number): string {
  const jam = Math.floor(totalMenit / 60)
  const menit = totalMenit % 60
  if (menit === 0) return `${jam} jam`
  return jam === 0 ? `${menit} menit` : `${jam} jam ${menit} menit`
}

export function formatEndurance(nilai?: string): string {
  const total = enduranceKeMenit(nilai)
  return total === null ? '-' : formatMenit(total)
}

export function selisihEndurance(awal?: string, akhir?: string): number | null {
  const a = enduranceKeMenit(awal)
  const b = enduranceKeMenit(akhir)
  if (a === null || b === null) return null
  return Math.max(a - b, 0)
}

export function isArmadaLaut(
  kategori: string | undefined,
): kategori is (typeof KATEGORI_ARMAPADA_LAUT)[number] {
  return KATEGORI_ARMAPADA_LAUT.includes(kategori as (typeof KATEGORI_ARMAPADA_LAUT)[number])
}

const POLA_ENDURANCE = /^(\d{1,3}):([0-5]\d)$/

function cekAngka(nilai: string): boolean {
  return /^\d+(\.\d+)?$/.test(nilai)
}

function cekPersen(nilai: string, nama: string): string | undefined {
  if (!cekAngka(nilai)) return `${nama} harus berupa angka.`
  const angka = Number(nilai)
  if (angka < 0 || angka > 100) return `${nama} harus antara 0 dan 100.`
  return undefined
}

function cekJam(nilai: string, nama: string): string | undefined {
  if (!/^\d{2}:\d{2}$/.test(nilai)) return `${nama} wajib diisi.`
  const [jam, menit] = nilai.split(':').map(Number)
  if (jam > 23 || menit > 59) return `${nama} tidak valid.`
  return undefined
}

export function validasiTahapAwal(form: FormLogbook): LogbookErrors {
  const e: LogbookErrors = {}

  if (!form.tanggal) e.tanggal = 'Tanggal wajib diisi.'
  else if (!isValidISODate(form.tanggal)) e.tanggal = 'Tanggal tidak valid.'

  if (form.jamBerangkat) {
    const err = cekJam(form.jamBerangkat, 'Jam keberangkatan')
    if (err) e.jamBerangkat = err
  }

  if (!form.rute.trim()) e.rute = 'Rute wajib diisi.'
  if (!form.tujuan.trim()) e.tujuan = 'Tujuan kegiatan wajib diisi.'
  if (!form.kategoriUnit) e.kategoriUnit = 'Kategori unit wajib dipilih.'
  if (!form.jenisUnit) e.jenisUnit = 'Jenis unit wajib dipilih.'
  if (!form.nahkoda.trim()) e.nahkoda = 'Pengguna wajib diisi.'

  if (!cekAngka(form.jumlahPersonel) || Number(form.jumlahPersonel) < 1) {
    e.jumlahPersonel = 'Jumlah personel minimal 1.'
  }

  if (!form.bbmSebelum.trim()) e.bbmSebelum = 'BBM sebelum wajib diisi.'
  else {
    const err = cekPersen(form.bbmSebelum, 'BBM sebelum')
    if (err) e.bbmSebelum = err
  }

  if (isArmadaLaut(form.kategoriUnit)) {
    if (!form.enduranceAwal.trim()) {
      e.enduranceAwal = 'Endurance awal wajib diisi untuk armada laut.'
    } else if (!POLA_ENDURANCE.test(form.enduranceAwal)) {
      e.enduranceAwal = 'Format harus HH:MM, contoh 80:30.'
    }
  } else if (form.kmSebelum && !cekAngka(form.kmSebelum)) {
    e.kmSebelum = 'Kilometer awal harus berupa angka.'
  }

  return e
}

export function validasiTahapAkhir(form: FormLogbook): LogbookErrors {
  const e: LogbookErrors = {}
  const laut = isArmadaLaut(form.kategoriUnit)

  const jamKembali = cekJam(form.jamKembali, 'Jam kepulangan')
  if (jamKembali) {
    e.jamKembali = jamKembali
  } else if (form.jamBerangkat) {
    const [jh, jm] = form.jamBerangkat.split(':').map(Number)
    const [kh, km] = form.jamKembali.split(':').map(Number)
    if (kh * 60 + km <= jh * 60 + jm) {
      e.jamKembali = 'Jam kembali harus setelah jam berangkat.'
    }
  }

  if (!form.bbmSesudah.trim()) {
    e.bbmSesudah = 'BBM sesudah wajib diisi untuk menandai perjalanan selesai.'
  } else {
    const err = cekPersen(form.bbmSesudah, 'BBM sesudah')
    if (err) {
      e.bbmSesudah = err
    } else if (cekAngka(form.bbmSebelum) && !(form.bbmTambahan ?? '').trim()) {
      const sebelum = Number(form.bbmSebelum)
      const sesudah = Number(form.bbmSesudah)
      if (sesudah > sebelum) {
        e.bbmSesudah =
          'BBM sesudah tidak boleh lebih besar dari BBM sebelum. Bila armada diisi BBM di tengah perjalanan, isi kolom BBM Tambahan.'
      }
    }
  }

  if ((form.bbmTambahan ?? '').trim()) {
    const errTambahan = cekPersen(form.bbmTambahan, 'BBM tambahan')
    if (errTambahan) e.bbmTambahan = errTambahan
  }

  if (laut) {
    if (!form.enduranceAkhir.trim()) {
      e.enduranceAkhir = 'Endurance akhir wajib diisi untuk menandai selesai.'
    } else if (!POLA_ENDURANCE.test(form.enduranceAkhir)) {
      e.enduranceAkhir = 'Format harus HH:MM, contoh 73:00.'
    } else if (POLA_ENDURANCE.test(form.enduranceAwal)) {
      const awal = enduranceKeMenit(form.enduranceAwal)!
      const akhir = enduranceKeMenit(form.enduranceAkhir)!
      if (akhir > awal) {
        e.enduranceAkhir = 'Endurance akhir tidak boleh lebih besar dari endurance awal.'
      }
    }
  } else {
    if (!form.kmSesudah.trim()) {
      e.kmSesudah = 'Kilometer sesudah wajib diisi untuk menandai selesai.'
    } else if (!cekAngka(form.kmSesudah)) {
      e.kmSesudah = 'Kilometer sesudah harus berupa angka.'
    } else if (cekAngka(form.kmSebelum) && Number(form.kmSesudah) < Number(form.kmSebelum)) {
      e.kmSesudah = 'Kilometer sesudah tidak boleh lebih kecil dari kilometer awal.'
    }
  }

  if (form.adalahOperasi) {
    if (!form.jenisOperasi.trim()) {
      e.jenisOperasi = 'Pilih jenis operasi (SAR/Evakuasi/Latihan/Patroli/Lainnya).'
    }
    if (!form.hasilOperasi.trim()) {
      e.hasilOperasi = 'Pilih hasil operasi (Berhasil/Sebagian Berhasil/Gagal).'
    }
  }

  return e
}

export function validasiLogbook(form: FormLogbook): LogbookErrors {
  return {...validasiTahapAwal(form), ...validasiTahapAkhir(form)}
}

export function statusPenggunaanOtomatis(form: FormLogbook): StatusPenggunaan {
  if (!form.jamKembali.trim()) {
    return form.jamBerangkat.trim() ? 'Sedang Digunakan' : 'Menunggu Penggunaan'
  }
  return 'Selesai'
}

export function tahapYangTertunda(status: StatusPenggunaan): TahapLogbook | null {
  if (status === 'Selesai' || status === 'SudahDiedit') return null
  return status === 'Menunggu Penggunaan' ? 'Awal' : 'Pelengkapan'
}

export function selisihKm(awal?: string, akhir?: string): number | null {
  if (!awal || !akhir || !cekAngka(awal) || !cekAngka(akhir)) return null
  return Math.max(Number(akhir) - Number(awal), 0)
}

export function fieldBelumLengkap(form: FormLogbook): string[] {
  const errors = validasiTahapAkhir(form)
  const label: Partial<Record<keyof FormLogbook, string>> = {
    jamKembali: 'jam kembali',
    bbmSesudah: 'BBM sesudah',
    enduranceAkhir: 'endurance akhir',
    kmSesudah: 'kilometer sesudah',
  }
  return Object.keys(errors)
    .map((k) => label[k as keyof FormLogbook])
    .filter((v): v is string => Boolean(v))
}

export function persenKeAngka(nilai: string): string {
  return nilai.replace('%', '').trim()
}

export function angkaKePersen(nilai: string): string {
  const bersih = nilai.trim()
  return bersih === '' ? '' : `${bersih}%`
}

export function logbookKeForm(logbook: LogbookPerjalanan): FormLogbook {
  return {
    tanggal: logbook.tanggal,
    jamBerangkat: logbook.jamBerangkat,
    jamKembali: logbook.jamKembali,
    rute: logbook.rute,
    tujuan: logbook.tujuan,
    kategoriUnit: logbook.kategoriUnit ?? '',
    jenisUnit: logbook.jenisUnit,
    nahkoda: logbook.nahkoda,
    jumlahPersonel: String(logbook.jumlahPersonel),
    bbmSebelum: persenKeAngka(logbook.bbmSebelum),
    bbmSesudah: persenKeAngka(logbook.bbmSesudah),
    bbmTambahan: persenKeAngka(logbook.bbmTambahan ?? ''),
    enduranceAwal: logbook.enduranceAwal ?? '',
    enduranceAkhir: logbook.enduranceAkhir ?? '',
    kmSebelum: logbook.kmSebelum ?? '',
    kmSesudah: logbook.kmSesudah ?? '',
    catatan: logbook.catatan,
    adalahOperasi: logbook.adalahOperasi ?? false,
    jenisOperasi: logbook.jenisOperasi ?? '',
    hasilOperasi: '',
    keteranganOperasi: '',
  }
}

// ─── HELPER MODEL, REFERENSI, STATUS LIVE & CHECKLIST ────────────────────────

export function labelModelAset(aset: Pick<Aset, 'merk' | 'tipe'> | null | undefined): string {
  if (!aset) return ''
  return [aset.merk, aset.tipe]
    .map((s) => (s ?? '').trim())
    .filter(Boolean)
    .join(' · ')
}

export function namaReferensiAset(
  aset:
    | (Pick<Aset, 'kategori' | 'nama'> & Partial<Pick<Aset, 'merk' | 'tipe' | 'namaReferensi'>>)
    | null
    | undefined,
): string {
  if (!aset) return ''

  if (aset.namaReferensi && aset.namaReferensi.trim()) {
    return aset.namaReferensi
  }

  const {kategori, merk, tipe, nama} = aset

  if (kategori === 'Mobil' && merk?.toLowerCase() === 'toyota' && tipe?.toLowerCase() === 'tf36') {
    return 'mobil dinas kakansar'
  }

  const namaLower = (nama || '').toLowerCase()
  if (
    namaLower.includes('out boat motor') ||
    namaLower.includes('speed boat') ||
    namaLower.includes('outboard motor')
  ) {
    return 'motor tempel'
  }

  if (
    kategori === 'Mobil' &&
    (tipe?.toLowerCase().includes('tf36') || namaLower.includes('dinas'))
  ) {
    return 'mobil dinas'
  }

  if (
    kategori === 'Kapal' &&
    (namaLower.includes('out boat') || namaLower.includes('speed boat'))
  ) {
    return 'motor tempel'
  }

  if (tipe) return tipe
  if (merk) return merk
  return nama || ''
}

export function hitungStatusAsetDariChecklist(
  items: ItemHasilPengecekan[],
): 'Rusak Berat' | 'Rusak Ringan' | null {
  if (items.some((i) => i.kondisi === 'Rusak Berat')) return 'Rusak Berat'
  if (items.some((i) => i.kondisi === 'Rusak Ringan')) return 'Rusak Ringan'
  return null
}

function normalUnit(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

function cocokTokenBatasKata(teks: string, token: string): boolean {
  if (!token) return false
  if (teks === token) return true
  if (token.length < 5) return false
  const m = new RegExp(
    `(?:^|[^a-z0-9])${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=$|[^a-z0-9])`,
  ).exec(teks)
  if (m) {
    const idx = m.index
    const kiri = teks.slice(0, idx)
    const kanan = teks.slice(idx + m[0].length)
    const diawaliToken = /^[^a-z0-9]*(?=[a-z0-9])(?=\d)/.test(kanan) || /^$/.test(kanan.trim())
    const diakhiriToken = /[a-z0-9]\d[^a-z0-9]*$/.test(kiri) || /^$/.test(kiri.trim())
    return diakhiriToken || diawaliToken
  }
  return false
}

type AsetUntukResolver = Pick<
  Aset,
  'id' | 'nama' | 'kode' | 'noPolisi' | 'tipe' | 'merk' | 'namaReferensi'
>

function kandidatAsetDariTeks(asets: AsetUntukResolver[], teks: string): AsetUntukResolver[][] {
  const byPolisi = asets.filter((a) => {
    const polisi = normalUnit(a.noPolisi ?? '')
    return polisi.length >= 4 && teks.includes(polisi)
  })

  const byKode = asets.filter((a) => teks === normalUnit(a.kode))

  const byReferensi = asets.filter((a) => {
    const ref = normalUnit(a.namaReferensi ?? '')
    if (!ref || ref.length < 3) return false
    if (teks === ref) return true
    const label = normalUnit(ref.split(/\s[—-]\s/)[0] ?? '')
    return label.length >= 4 && cocokTokenBatasKata(teks, label)
  })

  const byTipe = asets.filter((a) => {
    const tipe = normalUnit(a.tipe ?? '')
    return tipe.length >= 5 && cocokTokenBatasKata(teks, tipe)
  })

  const byMerk = asets.filter((a) => {
    const merk = normalUnit(a.merk ?? '')
    return merk.length >= 5 && cocokTokenBatasKata(teks, merk)
  })

  const byNamaPersis = asets.filter((a) => teks === normalUnit(a.nama))

  const byNamaTerkandung = asets.filter((a) => cocokTokenBatasKata(teks, normalUnit(a.nama)))

  const byNamaMengandung = asets.filter((a) => {
    const nama = normalUnit(a.nama)
    return teks.length >= 8 && nama.includes(teks)
  })

  return [
    byPolisi,
    byKode,
    byReferensi,
    byTipe,
    byMerk,
    byNamaPersis,
    byNamaTerkandung,
    byNamaMengandung,
  ]
}

export function cariAsetDariJenisUnit(
  unit: string,
  asets: AsetUntukResolver[],
): AsetUntukResolver | undefined {
  const teks = normalUnit(unit)
  if (!teks) return undefined

  const kelompok = kandidatAsetDariTeks(asets, teks)
  for (const kandidat of kelompok) {
    if (kandidat.length === 1) return kandidat[0]
  }
  return kelompok[5][0]
}

/**
 * Hitung status live aset dalam kompleksitas O(N × M) dengan membangun
 * himpunan ID aset aktif satu kali sebelum iterasi seluruh daftar aset.
 */
export function hitungStatusAsetLive(
  asets: Pick<
    Aset,
    'id' | 'nama' | 'kode' | 'status' | 'noPolisi' | 'tipe' | 'merk' | 'namaReferensi'
  >[],
  logbooks: Pick<LogbookPerjalanan, 'jenisUnit' | 'status'>[],
): Record<string, StatusAset> {
  const sedangDipakaiIds = new Set<string>()
  for (const l of logbooks) {
    if (l.status !== 'Sedang Digunakan') continue
    const cocok = cariAsetDariJenisUnit(l.jenisUnit, asets)
    if (cocok) sedangDipakaiIds.add(cocok.id)
  }

  const hasil: Record<string, StatusAset> = {}
  for (const aset of asets) {
    if (
      aset.status !== 'Dihapus' &&
      aset.status !== 'Rusak Berat' &&
      aset.status !== 'Rusak Ringan' &&
      sedangDipakaiIds.has(aset.id)
    ) {
      hasil[aset.id] = 'Sedang digunakan'
    } else {
      hasil[aset.id] = aset.status
    }
  }
  return hasil
}

export function bolehIsiChecklist(
  aset: Aset | undefined,
  userId: string,
  role: UserRole | '',
): boolean {
  if (!aset || !userId) return false
  if (role === 'AKUNTOR') return true
  return role === 'OPERATOR_LAPANGAN' && aset.penanggungJawab === userId
}

export function ekstrakItemRusak(items: ItemHasilPengecekan[]): BarisKendala[] {
  return items
    .filter((i) => i.kondisi === 'Rusak Ringan' || i.kondisi === 'Rusak Berat')
    .map((i) => ({
      label: i.label,
      merk: 'Standar',
      jumlah: '1 set',
      keterangan: i.keterangan,
      sifat: i.kondisi === 'Rusak Berat' ? ('Berat' as const) : ('Ringan' as const),
    }))
}

export function hitungTingkatKeparahan(items: ItemHasilPengecekan[]): TingkatKeparahan {
  return items.some((i) => i.kondisi === 'Rusak Berat') ? 'Tinggi' : 'Sedang'
}
