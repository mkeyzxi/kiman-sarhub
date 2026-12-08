// =============================================================================
// Mock Data - Dashboard Siap SAR
// Kantor Pencarian dan Pertolongan Kelas B Mamuju
// =============================================================================

import {
  BAGIAN_TEMPLATE,
  KETERANGAN_SERVICE_DEFAULT,
  NUP_MAX_DIGIT,
  cariAsetDariJenisUnit,
  hitungReadinessStats,
  nupTampil,
  todayISODate,
  type Aset,
  type BeritaAcara,
  type ChecklistHarian,
  type ChecklistKategori,
  type ChecklistTemplate,
  type EWSTicket,
  type InputAset,
  type JenisArmada,
  type LogbookPerjalanan,
  type ReadinessStats,
  type RiwayatAset,
  type StatusAset,
  type StatusBeritaAcara,
  type User,
} from "@/lib/domain-helpers";

export * from "@/lib/domain-helpers";

// -----------------------------------------------------------------------------
// 1. USERS
// -----------------------------------------------------------------------------

export const users: User[] = [
  {
    id: "usr-001",
    nama: "Medline",
    nip: "199810212022032001",
    role: "PENGELOLA_BMN",
    email: "199810212022032001@basarnas.ac.id",
    noTelepon: "0812-3456-7890",
    avatar: "/avatars/medlyn.png",
    aktif: true,
  },
  {
    id: "usr-002",
    nama: "Muhammad Makbul N",
    nip: "1111111111111111",
    role: "PENGELOLA_BMN",
    email: "1111111111111111@basarnas.ac.id",
    noTelepon: "0813-2345-6789",
    avatar: "/avatars/kaul.png",
    aktif: true,
  },
  {
    id: "usr-003",
    nama: "Mahmud Afandi",
    nip: "198208042009121003",
    role: "KAKANSAR",
    email: "198208042009121003@basarnas.ac.id",
    noTelepon: "0811-9876-5432",
    avatar: "/avatars/kansar.png",
    aktif: true,
  },
  {
    id: "usr-004",
    nama: "Oky Juneva Marsel",
    nip: "200006042025061006",
    role: "ADMIN_IT",
    email: "200006042025061006@basarnas.ac.id",
    noTelepon: "0821-1122-3344",
    avatar: "/avatars/rizky.png",
    aktif: true,
  },
  // Operator lapangan riil — selaras dengan scripts/create-supabase-users-v3.mjs.
  // usr-005..usr-008 sengaja dipertahankan sebagai ID lama agar referensi seed
  // logbook/checklist tetap valid; nama lama diganti dengan operator riil.
  {
    id: "usr-005",
    nama: "Fajar Farial",
    nip: "199709262022031001",
    role: "OPERATOR_LAPANGAN",
    email: "199709262022031001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/fajar.png",
    aktif: true,
  },
  {
    id: "usr-006",
    nama: "Hasril",
    nip: "198212022007121002",
    role: "OPERATOR_LAPANGAN",
    email: "198212022007121002@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/hasril.png",
    aktif: true,
  },
  {
    id: "usr-007",
    nama: "Ahmad Aidid",
    nip: "198807022022031001",
    role: "OPERATOR_LAPANGAN",
    email: "198807022022031001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/ahmad-aidid.png",
    aktif: true,
  },
  {
    id: "usr-008",
    nama: "Ardiansyah",
    nip: "198102142005021001",
    role: "OPERATOR_LAPANGAN",
    email: "198102142005021001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/ardiansyah.png",
    aktif: true,
  },
  {
    id: "usr-009",
    nama: "Agustang",
    nip: "198908082010121001",
    role: "OPERATOR_LAPANGAN",
    email: "198908082010121001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/agustang.png",
    aktif: true,
  },
  {
    id: "usr-010",
    nama: "Abd. Malik",
    nip: "198802052007121001",
    role: "OPERATOR_LAPANGAN",
    email: "198802052007121001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/abd-malik.png",
    aktif: true,
  },
  {
    id: "usr-011",
    nama: "Muhammad Adiaksa",
    nip: "199806052022031001",
    role: "OPERATOR_LAPANGAN",
    email: "199806052022031001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/adiaksa.png",
    aktif: true,
  },
  {
    id: "usr-012",
    nama: "Agan Kalana",
    nip: "199811182022031001",
    role: "OPERATOR_LAPANGAN",
    email: "199811182022031001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/agan.png",
    aktif: true,
  },
  {
    id: "usr-013",
    nama: "Haerul Vikra",
    nip: "200001052025211020",
    role: "OPERATOR_LAPANGAN",
    email: "200001052025211020@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/haerul.png",
    aktif: true,
  },
  {
    id: "usr-014",
    nama: "Muh. Abduh Yanis",
    nip: "200206132025061001",
    role: "OPERATOR_LAPANGAN",
    email: "200206132025061001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/abduh.png",
    aktif: true,
  },
  {
    id: "usr-015",
    nama: "Ibnu Anjaya",
    nip: "200004152022031002",
    role: "OPERATOR_LAPANGAN",
    email: "200004152022031002@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/ibnu.png",
    aktif: true,
  },
  {
    id: "usr-016",
    nama: "Calvin Datundelang",
    nip: "200305132025061001",
    role: "OPERATOR_LAPANGAN",
    email: "200305132025061001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/calvin.png",
    aktif: true,
  },
  {
    id: "usr-017",
    nama: "Wahyudi",
    nip: "199807192025211027",
    role: "OPERATOR_LAPANGAN",
    email: "199807192025211027@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/wahyudi.png",
    aktif: true,
  },
  {
    id: "usr-018",
    nama: "Muhammad Fajrin S.Y.",
    nip: "199610042025211053",
    role: "OPERATOR_LAPANGAN",
    email: "199610042025211053@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/fajrin.png",
    aktif: true,
  },
  {
    id: "usr-019",
    nama: "Sulaeman Mustamin",
    nip: "200409052025061001",
    role: "OPERATOR_LAPANGAN",
    email: "200409052025061001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/sulaeman.png",
    aktif: true,
  },
  {
    id: "usr-020",
    nama: "Akmal Suryadil",
    nip: "199612212022031001",
    role: "OPERATOR_LAPANGAN",
    email: "199612212022031001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/akmal.png",
    aktif: true,
  },
  {
    id: "usr-021",
    nama: "Muhammad Akbar",
    nip: "199705052022031001",
    role: "OPERATOR_LAPANGAN",
    email: "199705052022031001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/akbar.png",
    aktif: true,
  },
  {
    id: "usr-022",
    nama: "Andi Juli Adenam Syariyanto",
    nip: "198607222007121001",
    role: "OPERATOR_LAPANGAN",
    email: "198607222007121001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/andi-juli.png",
    aktif: true,
  },
  {
    id: "usr-023",
    nama: "Andrie Nurseta",
    nip: "199811292022031001",
    role: "OPERATOR_LAPANGAN",
    email: "199811292022031001@basarnas.ac.id",
    noTelepon: "-",
    avatar: "/avatars/andrie.png",
    aktif: true,
  },
];

/**
 * Pemetaan penanggung jawab aset ke operator lapangan.
 *
 * Nilai disimpan sebagai **NIP** (bukan `usr-XXX`) — NIP adalah kunci
 * identitas standar di seluruh app. NIP mengikuti
 * `scripts/create-supabase-users-v3.mjs` (source of truth user Supabase).
 */
const PJ_ASET = {
  fajar: "199709262022031001",
  hasril: "198212022007121002",
  ahmadAidid: "198807022022031001",
  ardiansyah: "198102142005021001",
  agustang: "198908082010121001",
  abdMalik: "198802052007121001",
  adiaksa: "199806052022031001",
  agan: "199811182022031001",
  haerul: "200001052025211020",
  abduh: "200206132025061001",
  ibnu: "200004152022031002",
  calvin: "200305132025061001",
  wahyudi: "199807192025211027",
  fajrin: "199610042025211053",
  sulaeman: "200409052025061001",
  akmal: "199612212022031001",
  akbar: "199705052022031001",
  andi: "198607222007121001",
  andrie: "199811292022031001",
} as const;

// -----------------------------------------------------------------------------
// 2. ASET BMN
// -----------------------------------------------------------------------------

export const asetList: Aset[] = [
  {
    id: "ast-001",
    nama: "Sedan",
    kode: "3020101001-000001",
    nup: "000001",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020101001-000001.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.abdMalik,
    keterangan: "Digunakan sendiri untuk operasional · No. Polisi: DC 1801",
    riwayat: [
      {
        tanggal: "2009-11-26",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020101001",
    merk: "Toyota",
    tipe: "Corolla Altis 1.8 GAT",
    noPolisi: "DC 1801",
    tanggalPerolehan: "2009-11-26",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 325600000,
    nilaiPenyusutan: 325600000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637C91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-002",
    nama: "Sepeda Motor",
    kode: "3020104001-000003",
    nup: "000003",
    kategori: "Motor",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020104001-000003.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.akmal,
    keterangan: "Digunakan sendiri untuk operasional · No. Polisi: DC 3481",
    riwayat: [
      {
        tanggal: "2011-11-21",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020104001",
    merk: "Kawasaki",
    tipe: "LX 150L",
    noStnk: "08086917",
    noPolisi: "DC 3481",
    tanggalPerolehan: "2011-11-21",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 26235000,
    nilaiPenyusutan: 26235000,
    nilaiBuku: 0,
    jumlahFoto: 3,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637D91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-003",
    nama: "Sepeda Motor",
    kode: "3020104001-000005",
    nup: "000005",
    kategori: "Motor",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2025-07-30",
    gambar: "/asets/3020104001-000005.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.sulaeman,
    keterangan: "Digunakan sendiri untuk operasional · No. Polisi: B 3183 PKQ",
    riwayat: [
      {
        tanggal: "2024-05-28",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2025).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2025-07-30",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2025.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020104001",
    merk: "Kawasaki",
    tipe: "KLX 230",
    noStnk: "B 3183 PKQ",
    noPolisi: "B 3183 PKQ",
    tanggalPerolehan: "2024-05-28",
    noPsp: "85/MK/KNL.1501/2025",
    tanggalPsp: "2025-07-30",
    nilaiPerolehan: 51700000,
    nilaiPenyusutan: 18464285,
    nilaiBuku: 33235715,
    umurAsetTahun: 9,
    jumlahFoto: 2,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "1B3963EF530D198BE063BBAAD80A4BDF",
    statusBmn: "Aktif",
  },
  {
    id: "ast-004",
    nama: "Sepeda Motor",
    kode: "3020104001-000006",
    nup: "000006",
    kategori: "Motor",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2025-07-30",
    gambar: "/asets/3020104001-000006.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.akbar,
    keterangan: "Digunakan sendiri untuk operasional · No. Polisi: B 3184 PKQ",
    riwayat: [
      {
        tanggal: "2024-05-28",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2025).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2025-07-30",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2025.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020104001",
    merk: "Kawasaki",
    tipe: "KLX 230",
    noStnk: "B 3184 PKQ",
    noPolisi: "B 3184 PKQ",
    tanggalPerolehan: "2024-05-28",
    noPsp: "85/MK/KNL.1501/2025",
    tanggalPsp: "2025-07-30",
    nilaiPerolehan: 51700000,
    nilaiPenyusutan: 18464285,
    nilaiBuku: 33235715,
    umurAsetTahun: 9,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "1B3963EF530E198BE063BBAAD80A4BDF",
    statusBmn: "Aktif",
  },
  {
    id: "ast-005",
    nama: "Sepeda Motor",
    kode: "3020104001-000007",
    nup: "000007",
    kategori: "Motor",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2026-06-29",
    gambar: "/asets/3020104001-000007.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.calvin,
    keterangan: "Digunakan sendiri untuk operasional · No. Polisi: DC 3480",
    riwayat: [
      {
        tanggal: "2015-10-12",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2026).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2026-06-29",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2026.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020104001",
    merk: "Kawasaki",
    tipe: "KLX 150 L",
    noStnk: "08086916",
    noPolisi: "DC 3480",
    tanggalPerolehan: "2015-10-12",
    noPsp: "85/MK/KNL.1501/2026",
    tanggalPsp: "2026-06-29",
    nilaiPerolehan: 31728400,
    nilaiPenyusutan: 31728400,
    nilaiBuku: 0,
    jumlahFoto: 3,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "42ADDA9AB8F345C7E06365E7D80A24DF",
    statusBmn: "Aktif",
  },
  {
    id: "ast-006",
    nama: "Mobil Operasional PJR",
    kode: "3020105058-000001",
    nup: "000001",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105058-000001.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.fajrin,
    keterangan: "Digunakan sendiri untuk dinas jabatan",
    riwayat: [
      {
        tanggal: "2020-03-20",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020105058",
    merk: "Toyota",
    tipe: "TF36",
    tanggalPerolehan: "2020-03-20",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 468830000,
    nilaiPenyusutan: 435342143,
    nilaiBuku: 33487857,
    umurAsetTahun: 1,
    jumlahFoto: 2,
    statusPenggunaan: "Digunakan sendiri untuk dinas jabatan",
    kodeRegister: "E13C04DF636891F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-007",
    nama: "Rescue Truck",
    kode: "3020105062-000004",
    nup: "000004",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105062-000004.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.adiaksa,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 8982",
    riwayat: [
      {
        tanggal: "2018-08-15",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020105062",
    merk: "Isuzu",
    noStnk: "08086913",
    noPolisi: "DC 8982",
    tanggalPerolehan: "2018-08-15",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 1675850000,
    nilaiPenyusutan: 1675850000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF636A91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-008",
    nama: "Rescue Truck",
    kode: "3020105062-000005",
    nup: "000005",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105062-000005.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.wahyudi,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 8977",
    riwayat: [
      {
        tanggal: "2020-08-31",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020105062",
    merk: "Isuzu",
    tipe: "",
    noStnk: "08086911",
    noPolisi: "DC 8977",
    tanggalPerolehan: "2020-08-31",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 1847230000,
    nilaiPenyusutan: 1583340000,
    nilaiBuku: 263890000,
    umurAsetTahun: 2,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF637E91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-009",
    nama: "Rescue Truck",
    kode: "3020105062-000006",
    nup: "000006",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2025-07-30",
    gambar: "/asets/3020105062-000006.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.abduh,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 8981",
    riwayat: [
      {
        tanggal: "2022-02-07",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2025).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2025-07-30",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2025.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020105062",
    merk: "Isuzu",
    tipe: "NPS 75",
    noStnk: "DC 8981",
    noPolisi: "DC 8981",
    tanggalPerolehan: "2022-02-07",
    noPsp: "85/MK/KNL.1501/2025",
    tanggalPsp: "2025-07-30",
    nilaiPerolehan: 2317610375,
    nilaiPenyusutan: 1489892383,
    nilaiBuku: 827717992,
    umurAsetTahun: 5,
    jumlahFoto: 3,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E49B7D64087CDB1FE0531661F20AD642",
    statusBmn: "Aktif",
  },
  {
    id: "ast-010",
    nama: "Rescue Car Type I",
    kode: "3020105128-000003",
    nup: "000003",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105128-000003.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.hasril,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: B 9891 PSC",
    riwayat: [
      {
        tanggal: "2013-06-28",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020105128",
    merk: "Isuzu",
    tipe: "Dmax Compartemen",
    noPolisi: "B 9891 PSC",
    tanggalPerolehan: "2013-06-28",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 630080000,
    nilaiPenyusutan: 630080000,
    nilaiBuku: 0,
    jumlahFoto: 2,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF636591F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-011",
    nama: "Rescue Car Type I",
    kode: "3020105128-000006",
    nup: "000006",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105128-000006.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ibnu,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 8979",
    riwayat: [
      {
        tanggal: "2020-07-30",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020105128",
    merk: "Isuzu",
    tipe: "Dmax Double Cabin",
    noStnk: "08086912",
    noPolisi: "DC 8979",
    tanggalPerolehan: "2020-07-30",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 881580000,
    nilaiPenyusutan: 755640000,
    nilaiBuku: 125940000,
    umurAsetTahun: 2,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF636991F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-012",
    nama: "Rescue Car Type II",
    kode: "3020105129-000005",
    nup: "000005",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105129-000005.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.haerul,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 8978",
    riwayat: [
      {
        tanggal: "2020-07-30",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020105129",
    merk: "Isuzu",
    tipe: "Dmax Double Cabin",
    noStnk: "08086910",
    noPolisi: "DC 8978",
    tanggalPerolehan: "2020-07-30",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 756250000,
    nilaiPenyusutan: 648214285,
    nilaiBuku: 108035715,
    umurAsetTahun: 2,
    jumlahFoto: 2,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF637891F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-013",
    nama: "Rescue Car Type II",
    kode: "3020105129-000006",
    nup: "000006",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105129-000006.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.akmal,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 8980",
    riwayat: [
      {
        tanggal: "2020-07-30",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020105129",
    merk: "Isuzu",
    tipe: "Dmax Double Cabin",
    noStnk: "08086909",
    noPolisi: "DC 8980",
    tanggalPerolehan: "2020-07-30",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 756250000,
    nilaiPenyusutan: 648214285,
    nilaiBuku: 108035715,
    umurAsetTahun: 2,
    jumlahFoto: 3,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF636E91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-014",
    nama: "Rescue Car Type II",
    kode: "3020105129-000008",
    nup: "000008",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105129-000008.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.agustang,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 1802",
    riwayat: [
      {
        tanggal: "2014-10-16",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020105129",
    merk: "Isuzu",
    tipe: "Dmax Compartemen",
    noStnk: "08086914",
    noPolisi: "DC 1802",
    tanggalPerolehan: "2014-10-16",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 648450000,
    nilaiPenyusutan: 648450000,
    nilaiBuku: 0,
    jumlahFoto: 2,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF637491F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-015",
    nama: "Rescue Car Type II",
    kode: "3020105129-000009",
    nup: "000009",
    kategori: "Mobil",
    status: "Standby",
    lokasi: "Gudang Kendaraan",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020105129-000009.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.akbar,
    keterangan: "Digunakan sendiri untuk kendaraan fungsional Lainnya · No. Polisi: DC 8145",
    riwayat: [
      {
        tanggal: "2009-01-07",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020105129",
    merk: "Isuzu",
    tipe: "Dmax Double Cabin",
    noStnk: "16069361",
    noPolisi: "DC 8145",
    tanggalPerolehan: "2009-01-07",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 321290000,
    nilaiPenyusutan: 321290000,
    nilaiBuku: 0,
    jumlahFoto: 3,
    statusPenggunaan: "Digunakan sendiri untuk kendaraan fungsional Lainnya",
    kodeRegister: "E13C04DF636D91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-016",
    nama: "Speed Boat / Motor Tempel",
    kode: "3020302001-000001",
    nup: "000001",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020302001-000001.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.fajar,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2009-04-01",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020302001",
    merk: "Gemini",
    tipe: "SEA RIDER",
    tanggalPerolehan: "2009-04-01",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 1058750000,
    nilaiPenyusutan: 1058750000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637391F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-017",
    nama: "Speed Boat / Motor Tempel",
    kode: "3020302001-000002",
    nup: "000002",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2023-11-07",
    gambar: "/asets/3020302001-000002.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ardiansyah,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2022-02-07",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: SK.SU-187/PL.01.05/XI/BSN-2023).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2023-11-07",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor SK.SU-187/PL.01.05/XI/BSN-2023.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020302001",
    merk: "Yamaha",
    tipe: "E25BMH",
    tanggalPerolehan: "2022-02-07",
    noPsp: "SK.SU-187/PL.01.05/XI/BSN-2023",
    tanggalPsp: "2023-11-07",
    nilaiPerolehan: 66000000,
    nilaiPenyusutan: 29700000,
    nilaiBuku: 36300000,
    umurAsetTahun: 11,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E49B7D640864DB1FE0531661F20AD642",
    statusBmn: "Aktif",
  },
  {
    id: "ast-018",
    nama: "Out Boat Motor",
    kode: "3020303004-000001",
    nup: "000001",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2023-11-07",
    gambar: "/asets/3020303004-000001.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.hasril,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2013-12-16",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: SK.SU-187/PL.01.05/XI/BSN-2023).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2023-11-07",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor SK.SU-187/PL.01.05/XI/BSN-2023.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "E40 JMHL",
    tanggalPerolehan: "2013-12-16",
    noPsp: "SK.SU-187/PL.01.05/XI/BSN-2023",
    tanggalPsp: "2023-11-07",
    nilaiPerolehan: 40700000,
    nilaiPenyusutan: 40700000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637A91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-019",
    nama: "Out Boat Motor",
    kode: "3020303004-000002",
    nup: "000002",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2023-11-07",
    gambar: "/asets/3020303004-000002.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ahmadAidid,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2002-04-30",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: SK.SU-187/PL.01.05/XI/BSN-2023).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2023-11-07",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor SK.SU-187/PL.01.05/XI/BSN-2023.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "40 PK ENDURO",
    tanggalPerolehan: "2002-04-30",
    noPsp: "SK.SU-187/PL.01.05/XI/BSN-2023",
    tanggalPsp: "2023-11-07",
    nilaiPerolehan: 25435000,
    nilaiPenyusutan: 25435000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF638091F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-020",
    nama: "Out Boat Motor",
    kode: "3020303004-000003",
    nup: "000003",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020303004-000003.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.fajar,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2009-04-01",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "ENDURO",
    tanggalPerolehan: "2009-04-01",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 144375000,
    nilaiPenyusutan: 144375000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637F91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-021",
    nama: "Out Boat Motor",
    kode: "3020303004-000004",
    nup: "000004",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2020-12-16",
    gambar: "/asets/3020303004-000004.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ardiansyah,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2009-04-01",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 134/KM.6/WKN.15/KNL.01/2020).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2020-12-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 134/KM.6/WKN.15/KNL.01/2020.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "ENDURO",
    tanggalPerolehan: "2009-04-01",
    noPsp: "134/KM.6/WKN.15/KNL.01/2020",
    tanggalPsp: "2020-12-16",
    nilaiPerolehan: 144375000,
    nilaiPenyusutan: 144375000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF636C91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-022",
    nama: "Out Boat Motor",
    kode: "3020303004-000005",
    nup: "000005",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2023-11-07",
    gambar: "/asets/3020303004-000005.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.hasril,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2009-01-07",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: SK.SU-187/PL.01.05/XI/BSN-2023).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2023-11-07",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor SK.SU-187/PL.01.05/XI/BSN-2023.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "25 PK",
    tanggalPerolehan: "2009-01-07",
    noPsp: "SK.SU-187/PL.01.05/XI/BSN-2023",
    tanggalPsp: "2023-11-07",
    nilaiPerolehan: 32175000,
    nilaiPenyusutan: 32175000,
    nilaiBuku: 0,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637B91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-023",
    nama: "Out Boat Motor",
    kode: "3020303004-000006",
    nup: "000006",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-16",
    gambar: "/asets/3020303004-000006.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ahmadAidid,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2021-06-04",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 65/KM.6/KNL.1501/2024).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2024-07-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 65/KM.6/KNL.1501/2024.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303004",
    tanggalPerolehan: "2021-06-04",
    noPsp: "65/KM.6/KNL.1501/2024",
    tanggalPsp: "2024-07-16",
    nilaiPerolehan: 383350000,
    nilaiPenyusutan: 210842500,
    nilaiBuku: 172507500,
    umurAsetTahun: 9,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF636691F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-024",
    nama: "Out Boat Motor",
    kode: "3020303004-000007",
    nup: "000007",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-16",
    gambar: "/asets/3020303004-000007.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.fajar,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2021-06-04",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 65/KM.6/KNL.1501/2024).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2024-07-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 65/KM.6/KNL.1501/2024.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303004",
    tanggalPerolehan: "2021-06-04",
    noPsp: "65/KM.6/KNL.1501/2024",
    tanggalPsp: "2024-07-16",
    nilaiPerolehan: 383350000,
    nilaiPenyusutan: 210842500,
    nilaiBuku: 172507500,
    umurAsetTahun: 9,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF636F91F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-025",
    nama: "Out Boat Motor",
    kode: "3020303004-000008",
    nup: "000008",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-16",
    gambar: "/asets/3020303004-000008.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ardiansyah,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2021-12-27",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 65/KM.6/KNL.1501/2024).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2024-07-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 65/KM.6/KNL.1501/2024.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303004",
    tanggalPerolehan: "2021-12-27",
    noPsp: "65/KM.6/KNL.1501/2024",
    tanggalPsp: "2024-07-16",
    nilaiPerolehan: 134902900,
    nilaiPenyusutan: 67451450,
    nilaiBuku: 67451450,
    umurAsetTahun: 10,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E0C89D0C60AB1FCCE0531561F20A3CE6",
    statusBmn: "Aktif",
  },
  {
    id: "ast-026",
    nama: "Out Boat Motor",
    kode: "3020303004-000009",
    nup: "000009",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-16",
    gambar: "/asets/3020303004-000009.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.hasril,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2021-12-27",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 65/KM.6/KNL.1501/2024).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2024-07-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 65/KM.6/KNL.1501/2024.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303004",
    tanggalPerolehan: "2021-12-27",
    noPsp: "65/KM.6/KNL.1501/2024",
    tanggalPsp: "2024-07-16",
    nilaiPerolehan: 134902900,
    nilaiPenyusutan: 67451450,
    nilaiBuku: 67451450,
    umurAsetTahun: 10,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E0C89D0C60651FCCE0531561F20A3CE6",
    statusBmn: "Aktif",
  },
  {
    id: "ast-027",
    nama: "Out Boat Motor",
    kode: "3020303004-000010",
    nup: "000010",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-18",
    gambar: "/asets/3020303004-000010.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ahmadAidid,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2023-10-02",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: SK.SU-125/PL.01.05/VII/BSN-2024).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2024-07-18",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor SK.SU-125/PL.01.05/VII/BSN-2024.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "E30HMHL",
    tanggalPerolehan: "2023-10-02",
    noPsp: "SK.SU-125/PL.01.05/VII/BSN-2024",
    tanggalPsp: "2024-07-18",
    nilaiPerolehan: 55000000,
    nilaiPenyusutan: 16500000,
    nilaiBuku: 38500000,
    umurAsetTahun: 14,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "0BD126B590064388E063BAAAD80AEB94",
    statusBmn: "Aktif",
  },
  {
    id: "ast-028",
    nama: "Out Boat Motor",
    kode: "3020303004-000011",
    nup: "000011",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-18",
    gambar: "/asets/3020303004-000011.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.fajar,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2023-10-02",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: SK.SU-125/PL.01.05/VII/BSN-2024).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2024-07-18",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor SK.SU-125/PL.01.05/VII/BSN-2024.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "E30HMHL",
    tanggalPerolehan: "2023-10-02",
    noPsp: "SK.SU-125/PL.01.05/VII/BSN-2024",
    tanggalPsp: "2024-07-18",
    nilaiPerolehan: 55000000,
    nilaiPenyusutan: 16500000,
    nilaiBuku: 38500000,
    umurAsetTahun: 14,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "0BD126B590074388E063BAAAD80AEB94",
    statusBmn: "Aktif",
  },
  {
    id: "ast-029",
    nama: "Out Boat Motor",
    kode: "3020303004-000012",
    nup: "000012",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2026-06-29",
    gambar: "/asets/3020303004-000012.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ardiansyah,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2025-12-31",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2026).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2026-06-29",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2026.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "F300 DET",
    tanggalPerolehan: "2025-12-31",
    noPsp: "85/MK/KNL.1501/2026",
    tanggalPsp: "2026-06-29",
    nilaiPerolehan: 590520000,
    nilaiPenyusutan: 59052000,
    nilaiBuku: 531468000,
    umurAsetTahun: 18,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "49F9B13DFF103C23E06366E7D80A6961",
    statusBmn: "Aktif",
  },
  {
    id: "ast-030",
    nama: "Out Boat Motor",
    kode: "3020303004-000013",
    nup: "000013",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2026-06-29",
    gambar: "/asets/3020303004-000013.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.hasril,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2025-12-31",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2026).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2026-06-29",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2026.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303004",
    merk: "Yamaha",
    tipe: "F300 DET",
    tanggalPerolehan: "2025-12-31",
    noPsp: "85/MK/KNL.1501/2026",
    tanggalPsp: "2026-06-29",
    nilaiPerolehan: 590520000,
    nilaiPenyusutan: 59052000,
    nilaiBuku: 531468000,
    umurAsetTahun: 18,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "49F9B13DFF113C23E06366E7D80A6961",
    statusBmn: "Aktif",
  },
  {
    id: "ast-031",
    nama: "Kapal SAR Kelas II",
    kode: "3020303037-000001",
    nup: "000001",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-16",
    gambar: "/asets/3020303037-000001.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.fajar,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2021-12-01",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 65/KM.6/KNL.1501/2024).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2024-07-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 65/KM.6/KNL.1501/2024.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303037",
    merk: "",
    tipe: "",
    tanggalPerolehan: "2021-12-01",
    noPsp: "65/KM.6/KNL.1501/2024",
    tanggalPsp: "2024-07-16",
    nilaiPerolehan: 47961632500,
    nilaiPenyusutan: 23980816250,
    nilaiBuku: 23980816250,
    umurAsetTahun: 10,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637991F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-032",
    nama: "Rigid Inflatable Boat (RIB) Kelas I",
    kode: "3020303040-000002",
    nup: "000002",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2024-07-16",
    gambar: "/asets/3020303040-000002.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.hasril,
    keterangan: "Digunakan sendiri untuk operasional · No. Polisi: RIB 02",
    riwayat: [
      {
        tanggal: "2021-06-04",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 65/KM.6/KNL.1501/2024).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2024-07-16",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 65/KM.6/KNL.1501/2024.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303040",
    merk: "Vektor",
    tipe: "RIB 1100",
    noPolisi: "RIB 02",
    tanggalPerolehan: "2021-06-04",
    noPsp: "65/KM.6/KNL.1501/2024",
    tanggalPsp: "2024-07-16",
    nilaiPerolehan: 2824819300,
    nilaiPenyusutan: 1553650615,
    nilaiBuku: 1271168685,
    umurAsetTahun: 9,
    jumlahFoto: 2,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "E13C04DF637091F5E0531561F20AF978",
    statusBmn: "Aktif",
  },
  {
    id: "ast-033",
    nama: "Rigid Inflatable Boat (RIB) Kelas I",
    kode: "3020303040-000006",
    nup: "000006",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2026-06-29",
    gambar: "/asets/3020303040-000006.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ahmadAidid,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2025-12-31",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2026).",
        userId: "199810212022032001",
      },
      {
        tanggal: "2026-06-29",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2026.",
        userId: "199810212022032001",
      },
    ],
    kodeBarang: "3020303040",
    merk: "Sea First",
    tipe: "",
    tanggalPerolehan: "2025-12-31",
    noPsp: "85/MK/KNL.1501/2026",
    tanggalPsp: "2026-06-29",
    nilaiPerolehan: 51559500,
    nilaiPenyusutan: 5155950,
    nilaiBuku: 46403550,
    umurAsetTahun: 18,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "49F9B13DFF123C23E06366E7D80A6961",
    statusBmn: "Aktif",
  },
  {
    id: "ast-034",
    nama: "Rigid Inflatable Boat (RIB) Kelas I",
    kode: "3020303040-000007",
    nup: "000007",
    kategori: "Kapal",
    status: "Standby",
    lokasi: "Dermaga / Gudang Perahu",
    tanggalPenetapan: "2026-06-29",
    gambar: "/asets/3020303040-000007.jpg",
    kondisi: "Baik",
    penanggungJawab: PJ_ASET.ardiansyah,
    keterangan: "Digunakan sendiri untuk operasional",
    riwayat: [
      {
        tanggal: "2025-12-31",
        aksi: "Perolehan BMN",
        keterangan: "Aset diperoleh dan tercatat dalam register BMN (PSP: 85/MK/KNL.1501/2026).",
        userId: "1111111111111111",
      },
      {
        tanggal: "2026-06-29",
        aksi: "Penetapan Status Penggunaan",
        keterangan: "Ditetapkan penggunaannya melalui PSP nomor 85/MK/KNL.1501/2026.",
        userId: "1111111111111111",
      },
    ],
    kodeBarang: "3020303040",
    merk: "",
    tipe: "",
    tanggalPerolehan: "2025-12-31",
    noPsp: "85/MK/KNL.1501/2026",
    tanggalPsp: "2026-06-29",
    nilaiPerolehan: 2458338090,
    nilaiPenyusutan: 245833809,
    nilaiBuku: 2212504281,
    umurAsetTahun: 18,
    jumlahFoto: 1,
    statusPenggunaan: "Digunakan sendiri untuk operasional",
    kodeRegister: "4A1EAB2403FBE536E06366E7D80AFB1D",
    statusBmn: "Aktif",
  },
];

// -----------------------------------------------------------------------------
// 3. EWS TICKETS (Early Warning System)
// -----------------------------------------------------------------------------

export const ewsTickets: EWSTicket[] = [
  {
    id: "ews-001",
    asetId: "ast-034",
    judul: "Kebocoran Halus pada Lambung RIB",
    deskripsi:
      "Ditemukan kebocoran halus pada sambungan lambung RBB SAR Rescue Boat setelah operasi terakhir. Perlu uji tekanan dan penambalan sebelum dipakai kembali.",
    tingkatKeparahan: "Sedang",
    status: "Diproses",
    tanggalBuat: "2026-09-25",
    tanggalUpdate: "2026-09-26",
    assignedTo: "1111111111111111",
  },
  {
    id: "ews-002",
    asetId: "ast-007",
    judul: "Mesin Rescue Truck Bunyi Kasar",
    deskripsi:
      "Rescue Truck ISUZU mengeluarkan bunyi kasar saat idle dan akselerasi. Khawatir mengganggu mobilisasi cepat saat operasi.",
    tingkatKeparahan: "Tinggi",
    status: "Diproses",
    tanggalBuat: "2026-09-27",
    tanggalUpdate: "2026-09-27",
    assignedTo: "199810212022032001",
  },
  {
    id: "ews-003",
    asetId: "ast-016",
    judul: "Mesin Tempel GEMINI Sulit Distarter",
    deskripsi:
      "Mesin tempel GEMINI SEA RIDER pada Speed Boat sering gagal distarter saat dingin. Dugaan awal masalah pada busi dan sistem bahan bakar.",
    tingkatKeparahan: "Rendah",
    status: "Menunggu",
    tanggalBuat: "2026-09-23",
    tanggalUpdate: "2026-09-23",
    assignedTo: "1111111111111111",
  },
  {
    id: "ews-004",
    asetId: "ast-020",
    judul: "Pompa Air Pendingin Lemah",
    deskripsi:
      "Out Boat Motor YAMAHA ENDURO menunjukkan aliran air pendingin yang melemah. Sudah dibersihkan, perlu pemantauan saat operasi berikutnya.",
    tingkatKeparahan: "Sedang",
    status: "Selesai",
    tanggalBuat: "2026-09-19",
    tanggalUpdate: "2026-09-20",
    assignedTo: "199810212022032001",
  },
  {
    id: "ews-005",
    asetId: "ast-031",
    judul: "GPS Navigasi Kapal SAR Tidak Akurat",
    deskripsi:
      "Perangkat GPS pada Kapal SAR Kelas II menunjukkan deviasi posisi hingga 150 meter, berpotensi mengganggu navigasi saat misi pencarian area luas.",
    tingkatKeparahan: "Rendah",
    status: "Selesai",
    tanggalBuat: "2026-09-07",
    tanggalUpdate: "2026-09-08",
    assignedTo: "200006042025061006",
  },
  {
    id: "ews-006",
    asetId: "ast-029",
    judul: "Tekanan Oli Mesin F300 Tidak Stabil",
    deskripsi:
      "Out Boat Motor Yamaha F300 DET menunjukkan tekanan oli tidak stabil pada putaran tinggi. Berisiko merusak mesin jika dipaksakan beroperasi.",
    tingkatKeparahan: "Tinggi",
    status: "Menunggu",
    tanggalBuat: "2026-09-26",
    tanggalUpdate: "2026-09-26",
    assignedTo: "1111111111111111",
  },
];

// -----------------------------------------------------------------------------
// 4. VERIFICATION QUEUE (Antrean Verifikasi)
// -----------------------------------------------------------------------------

export type TipeVerifikasi = "Draf Aset" | "Laporan Kerusakan";
export type StatusVerifikasi = "Menunggu" | "Disetujui" | "Ditolak";

export interface AntreanVerifikasi {
  id: string;
  tipe: TipeVerifikasi;
  judul: string;
  deskripsi: string;
  status: StatusVerifikasi;
  tanggalBuat: string;
  createdBy: string;
  catatanRevisi?: string;
}

export const antreanVerifikasi: AntreanVerifikasi[] = [
  {
    id: "ver-001",
    tipe: "Draf Aset",
    judul: "Penambahan Aset: Chain Stihl MS 261",
    deskripsi:
      "Pengajuan penambahan mesin chainset Stihl MS 261 untuk keperluan operasi SAR di daerah hutan dan pegunungan. Harga perkiraan Rp 18.500.000.",
    status: "Menunggu",
    tanggalBuat: "2026-09-26",
    createdBy: "199810212022032001",
  },
  {
    id: "ver-002",
    tipe: "Laporan Kerusakan",
    judul: "Kerusakan Rescue Truck - Rusak Ringan",
    deskripsi:
      "Rescue Truck ISUZU mengalami kebocoran halus pada sistem rem dan lampu kabin belakang mati. Perlu penggantian kampas rem dan pemeriksaan kelistrikan.",
    status: "Disetujui",
    tanggalBuat: "2026-09-25",
    createdBy: "198807022022031001",
    catatanRevisi:
      "Disetujui. Gunakan anggaran pemeliharaan Q3. Mohon sertakan foto kerusakan lebih detail pada laporan berikutnya.",
  },
  {
    id: "ver-003",
    tipe: "Laporan Kerusakan",
    judul: "Kerusakan RIB - Bocor Halus",
    deskripsi:
      "RIB Kelas I ditemukan bocor halus pada sambungan jahitan lambung. Sudah dilakukan penambalan sementara, perlu perbaikan permanen.",
    status: "Disetujui",
    tanggalBuat: "2026-09-19",
    createdBy: "199709262022031001",
  },
  {
    id: "ver-004",
    tipe: "Draf Aset",
    judul: "Penambahan Aset: Thermal Imaging Camera",
    deskripsi:
      "Pengajuan pembelian kamera termal FLIR untuk operasi pencarian korban dalam kondisi malam hari atau area berasap. Harga perkiraan Rp 85.000.000.",
    status: "Ditolak",
    tanggalBuat: "2026-09-21",
    createdBy: "199810212022032001",
    catatanRevisi:
      "Ditolak sementara karena melebihi pagu anggaran BMN tahun berjalan. Mohon ajukan kembali pada penganggaran tahun depan dengan kajian kebutuhan yang lebih komprehensif.",
  },
  {
    id: "ver-005",
    tipe: "Laporan Kerusakan",
    judul: "Kerusakan Mesin Tempel - Overheat",
    deskripsi:
      "Out Boat Motor Yamaha F300 DET mengalami overheat pada operasi terakhir. Perlu pemeriksaan sistem pendingin dan penggantian impeller.",
    status: "Menunggu",
    tanggalBuat: "2026-09-23",
    createdBy: "198212022007121002",
  },
];

// -----------------------------------------------------------------------------
// 5. CHECKLIST ITEMS (Template Kesiapan Aset)
// -----------------------------------------------------------------------------

export const checklistTemplates: ChecklistTemplate[] = [
  // ═══════════════════════════════════════════════════════════════════════════
  // TEMPLATE ARMADA
  // Seluruh template di bawah berasal dari form fisik kantor (lihat `sumber`).
  // Peralatan Medis/Komunikasi/Dokumentasi TIDAK memakai template — pemeriksa
  // mengetik sendiri itemnya pada mode "Input Manual" di halaman Buat Checklist.
  // ═══════════════════════════════════════════════════════════════════════════

  // ─── MOTOR TRAIL — MINGGUAN (19 item) ───────────────────────────────────────
  {
    id: "arm-motor-mingguan",
    nama: "Ceklist Perawatan Motor Trail (Mingguan)",
    kategori: "Motor",
    periode: "Mingguan",
    jenisArmada: "Motor",
    sumber: "Ceklist Perawatan Motor Trail B 3184 PKQ",
    items: [
      // Bagian 1 — Pemeriksaan Utama
      { id: "arm-motor-mingguan-01", label: "Level Oli Mesin", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-02", label: "Kondisi Ban", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-03", label: "Tekanan Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-04", label: "Keausan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-05", label: "Rantai Penggerak", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-06", label: "Baut Mur dan Pengencangan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-07", label: "Stang (Bergerak Lancar)", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-08", label: "Level Minyak Rem", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-09", label: "Kampas Rem", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-10", label: "Kerja Gas", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-11", label: "Tuas Kopling", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-12", label: "Klakson", wajib: true, kondisi: "Baik", keterangan: "" },
      // Bagian 2 — Kelistrikan & Perlengkapan
      { id: "arm-motor-mingguan-13", label: "Lampu Depan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-14", label: "Lampu Belakang / Rem", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-15", label: "Lampu Sein", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-16", label: "Engine Stop Switch", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-mingguan-17", label: "Standar Samping", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-18", label: "Indikator Spedometer", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-mingguan-19", label: "Kaca Spion", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
  },

  // ─── MOTOR TRAIL — HARIAN (19 item, sama dengan form mingguan) ─────────────
  // Form fisik kantor hanya punya satu bentuk ceklist motor (B 3184 PKQ),
  // jadi item harian mengikuti form yang sama dengan versi mingguan.
  {
    id: "arm-motor-harian",
    nama: "Ceklist Perawatan Motor Trail (Harian)",
    kategori: "Motor",
    periode: "Harian",
    jenisArmada: "Motor",
    sumber: "Ceklist Perawatan Motor Trail B 3184 PKQ",
    items: [
      // Bagian 1 — Pemeriksaan Utama
      { id: "arm-motor-harian-01", label: "Level Oli Mesin", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-02", label: "Kondisi Ban", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-03", label: "Tekanan Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-04", label: "Keausan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-05", label: "Rantai Penggerak", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-06", label: "Baut Mur dan Pengencangan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-07", label: "Stang (Bergerak Lancar)", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-08", label: "Level Minyak Rem", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-09", label: "Kampas Rem", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-10", label: "Kerja Gas", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-11", label: "Tuas Kopling", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-12", label: "Klakson", wajib: true, kondisi: "Baik", keterangan: "" },
      // Bagian 2 — Kelistrikan & Perlengkapan
      { id: "arm-motor-harian-13", label: "Lampu Depan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-14", label: "Lampu Belakang / Rem", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-15", label: "Lampu Sein", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-16", label: "Engine Stop Switch", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-motor-harian-17", label: "Standar Samping", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-18", label: "Indikator Spedometer", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-harian-19", label: "Kaca Spion", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
  },

  // ─── MOTOR TRAIL — BULANAN (3 item) ────────────────────────────────────────
  {
    id: "arm-motor-bulanan",
    nama: "Ceklist Perawatan Motor Trail (Bulanan)",
    kategori: "Motor",
    periode: "Bulanan",
    jenisArmada: "Motor",
    sumber: "Ceklist Perawatan Motor Trail B 3184 PKQ",
    items: [
      { id: "arm-motor-bulanan-01", label: "Baut Mur dan Pengencangan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-bulanan-02", label: "Kondisi Rantai", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-motor-bulanan-03", label: "Kampas Rem", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
  },

  // ─── MOBIL — HARIAN (35 item) ──────────────────────────────────────────────
  {
    id: "arm-mobil-harian",
    nama: "Ceklist Perawatan Kendaraan (Harian)",
    kategori: "Mobil",
    periode: "Harian",
    jenisArmada: "Mobil",
    sumber: "Ceklist Perawatan Kendaraan",
    items: [
      // A. Menjungkitkan Kabin
      { id: "arm-mobil-harian-01", label: "Oli Mesin", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-harian-02", label: "Oli Power Steering", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-03", label: "Fan Belt", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-04", label: "Tutup Radiator", wajib: true, kondisi: "Baik", keterangan: "" },
      // B. Dalam Kabin
      { id: "arm-mobil-harian-05", label: "Level Minyak Rem / Kopling", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-harian-06", label: "Radio Komunikasi", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-07", label: "Seat Belt (Sabuk Pengaman)", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-08", label: "Sirine & Lightbar", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-09", label: "Gerak Bebas Pedal Rem", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-harian-10", label: "Gerak Bebas Kopling", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-11", label: "Gerak Bebas Pedal Gas", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-12", label: "Instrumen Indikator", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-13", label: "Kemudahan Start Engine", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-14", label: "Langkah Tuas Rem Parkir", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-15", label: "Sapuan Wiper", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-16", label: "Kaca Spion Dalam", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-17", label: "Level Cairan Washer", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-18", label: "Gerak Bebas Kemudi", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-harian-19", label: "Klakson", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-20", label: "Power Window / Door Lock", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-21", label: "Kunci Roda & Toolkit", wajib: true, kondisi: "Baik", keterangan: "" },
      // C. Keliling Kendaraan
      { id: "arm-mobil-harian-22", label: "Lampu-Lampu", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-23", label: "Pegas Suspensi / Kaki-Kaki / Per Daun", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-harian-24", label: "Kebocoran / Tetesan Fluid", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-harian-25", label: "Kondisi Kaca-Kaca", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-26", label: "Wiper", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-27", label: "Saringan Bahan Bakar", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-28", label: "Rolling Door Compartment", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-29", label: "Engsel Pintu-Pintu", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-30", label: "Kunci Pintu-Pintu", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-31", label: "Towing", wajib: true, kondisi: "Baik", keterangan: "" },
      // D. Roda dan Ban
      { id: "arm-mobil-harian-32", label: "Tekanan Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-33", label: "Tapak dan Dinding Ban", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-harian-34", label: "Keausan Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-harian-35", label: "Pemasangan Velg", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
    ],
  },

  // ─── MOBIL — MINGGUAN (17 item) ────────────────────────────────────────────
  {
    id: "arm-mobil-mingguan",
    nama: "Ceklist Perawatan Kendaraan (Mingguan)",
    kategori: "Mobil",
    periode: "Mingguan",
    jenisArmada: "Mobil",
    sumber: "Ceklist Perawatan Kendaraan",
    items: [
      // Performa / Fungsi Sistem
      { id: "arm-mobil-mingguan-01", label: "Kerja AC", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-02", label: "Kerja Rem", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-mobil-mingguan-03", label: "Kerja Kopling", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-04", label: "Kerja Pedal Gas", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-05", label: "Kerja Kaki-Kaki", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-06", label: "Kerja Sistem 4WD", wajib: true, kondisi: "Baik", keterangan: "" },
      // Keliling Kendaraan (Mingguan)
      { id: "arm-mobil-mingguan-07", label: "Kaca Depan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-08", label: "Spion Luar", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-09", label: "Floodlight System", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-10", label: "Lampu-Lampu", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-11", label: "Level Cairan Pendingin", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-12", label: "APAR", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-13", label: "Plat Nopol", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-14", label: "Ban Cadangan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-15", label: "Kebersihan Kendaraan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-16", label: "Jok / Tempat Duduk", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-mobil-mingguan-17", label: "Kaca Film", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
  },

  // ─── MOBIL — BULANAN (1 item) ──────────────────────────────────────────────
  {
    id: "arm-mobil-bulanan",
    nama: "Ceklist Perawatan Kendaraan (Bulanan)",
    kategori: "Mobil",
    periode: "Bulanan",
    jenisArmada: "Mobil",
    sumber: "Ceklist Perawatan Kendaraan",
    items: [
      { id: "arm-mobil-bulanan-01", label: "Winch", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
    ],
  },

  // ─── RIB — PEMELIHARAAN (24 item) ───────────────────────────────────────────
  // Bagian A–C mengikuti `dokumentasi_rib_data.md`:
  //   A. Pemanasan Mesin  → pra-jalan, standar 15 menit / 100%
  //   B. Pengoperasian    → jam berangkat & jam kembali (WITA)
  //   C. Checklist BBM    → sisa kemarin, penambahan, saldo akhir
  // Bagian D adalah checklist pemeliharaan alut dari Jurnal RIB 01 & 02.
  {
    id: "arm-rib-pemeliharaan",
    nama: "Ceklist Pemeliharaan RIB",
    kategori: "Kapal",
    periode: "Harian",
    jenisArmada: "RIB",
    sumber: "Jurnal RIB 01 & 02 + Dokumentasi Data RIB",
    items: [
      // A. Pemanasan Mesin (Pra-Operasi) - standar 15 menit / 100%
      { id: "arm-rib-01", label: "Pemanasan Mesin Rutin / Pra-Jalan", wajib: true, kondisi: "Baik", keterangan: "Standar: 15 menit, 100%", isKritis: true },
      { id: "arm-rib-02", label: "Indikator Mesin Aman Setelah Pemanasan", wajib: true, kondisi: "Baik", keterangan: "Mesin beroperasi normal, indikator aman" },
      // B. Pengoperasian Alut
      { id: "arm-rib-03", label: "Jam Berangkat (WITA)", wajib: true, kondisi: "Baik", keterangan: "Contoh: 08:00 WITA" },
      { id: "arm-rib-04", label: "Jam Kembali (WITA)", wajib: true, kondisi: "Baik", keterangan: "Contoh: 12:00 WITA - Patroli Alut / Misi SAR" },
      // C. Checklist & Pemantauan Pengisian BBM
      { id: "arm-rib-05", label: "Sisa BBM Kemarin (Liter / % / Status)", wajib: true, kondisi: "Baik", keterangan: "Contoh: 50 L / 40% - Cukup atau Kurang", isKritis: true },
      { id: "arm-rib-06", label: "Penambahan BBM (Liter / % / No. Struk)", wajib: true, kondisi: "Baik", keterangan: "Contoh: 60 L / 50% - No. Struk / Sumber BBM" },
      { id: "arm-rib-07", label: "Saldo Akhir BBM (Total Liter / % / Kondisi Tanki)", wajib: true, kondisi: "Baik", keterangan: "Contoh: 110 L / 90% - Penuh, Cukup, atau Perlu Re-fill", isKritis: true },
      // D. Pemeliharaan alut RIB
      { id: "arm-rib-08", label: "Tali Tros", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-09", label: "Lunas", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-rib-10", label: "Ban Pelampung", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-rib-11", label: "Deck", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-12", label: "Transom (Stand Mesin)", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-rib-13", label: "Starting Engine", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-rib-14", label: "Kap Mesin Kanan", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-15", label: "Kap Mesin Kiri", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-16", label: "Karbulator", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-17", label: "Selang BBM", wajib: true, kondisi: "Baik", keterangan: "", isKritis: true },
      { id: "arm-rib-18", label: "Busi", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-19", label: "Dinamo Stater", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-20", label: "Dinamo Strom", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-21", label: "Hydraulic Mesin", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-22", label: "Aki / Baterai", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-23", label: "GPS Furuno", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rib-24", label: "GPS Stracking", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
  },

  // ─── KN SAR — HARIAN ───────────────────────────────────────────────────────
  {
    id: "arm-kapalar-harian",
    nama: "Ceklist Kapal Khusus SAR (Harian)",
    kategori: "Kapal",
    periode: "Harian",
    jenisArmada: "Kapal",
    sumber: "Logbook Kapal SAR KN SAR MAMUJU 01",
    items: [
      // Alat Navigasi & Komunikasi
      { id: "arm-kapalar-01", label: "Alat Navigasi", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-kapalar-02", label: "Alat Komunikasi", wajib: true, kondisi: "Baik", keterangan: "" },
      // Persentase BBM & Endurance
      { id: "arm-kapalar-03", label: "Persentase BBM", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-kapalar-04", label: "Endurance", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-kapalar-05", label: "Kecepatan Rata", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
  },

  // ─── RBB — HARIAN (item sama dengan kapal khusus SAR) ───────────────────────
  {
    id: "arm-rbb-harian",
    nama: "Ceklist RBB (Harian)",
    kategori: "Kapal",
    periode: "Harian",
    jenisArmada: "RBB",
    sumber: "Logbook RBB 309 MAMUJU",
    items: [
      // Alat Navigasi & Komunikasi
      { id: "arm-rbb-01", label: "Alat Navigasi", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rbb-02", label: "Alat Komunikasi", wajib: true, kondisi: "Baik", keterangan: "" },
      // Persentase BBM & Endurance
      { id: "arm-rbb-03", label: "Persentase BBM", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rbb-04", label: "Endurance", wajib: true, kondisi: "Baik", keterangan: "" },
      { id: "arm-rbb-05", label: "Kecepatan Rata", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
  },
];

/** Kembalikan item template sebagai daftar kategori/bagian sesuai form fisik. */
export function getKategoriTemplate(templateId: string): ChecklistKategori[] {
  const template = checklistTemplates.find((t) => t.id === templateId);
  if (!template) return [];

  const bagian = BAGIAN_TEMPLATE[templateId];
  if (!bagian) {
    return [{ nama: template.nama, items: template.items }];
  }

  let dari = 0;
  return bagian.map((b) => {
    const items = template.items.slice(dari, b.upto);
    dari = b.upto;
    return { nama: b.nama, items };
  });
}

/** Total item kritis pada sebuah template (dasar aturan EWS). */
export function countItemKritis(templateId: string): number {
  const template = checklistTemplates.find((t) => t.id === templateId);
  return template?.items.filter((i) => i.isKritis).length ?? 0;
}

/** Daftar template untuk armada tertentu, dipakai filter di halaman form. */
export function getTemplateByArmada(jenisArmada: JenisArmada): ChecklistTemplate[] {
  return checklistTemplates.filter((t) => t.jenisArmada === jenisArmada);
}

// -----------------------------------------------------------------------------
// 5b. DATA TAMBAHAN (BBM RIB 02, Catatan Perbaikan, dll)
// -----------------------------------------------------------------------------

// Pengisian BBM RIB 02 (format asli: Sisa Kemarin, Penambahan, Saldo Akhir)
export const pengisianBBM_RIB02 = {
  sisaKemarin: "45%",
  penambahan: "30 Liter",
  saldoAkhir: "75%",
};

// Catatan Penggantian/Perbaikan Sarana Darat
export interface CatatanPerbaikan {
  tanggal: string;
  detailPekerjaan: string;
  pelaksana: string;
}

export const catatanPerbaikanDarat: CatatanPerbaikan[] = [
  {
    tanggal: "2026-09-20",
    detailPekerjaan: "Ganti oli mesin dan filter",
    pelaksana: "Bengkel Resmi Toyota Mamuju",
  },
  {
    tanggal: "2026-09-15",
    detailPekerjaan: "Perbaikan sistem rem",
    pelaksana: "Bengkel Resmi Toyota Mamuju",
  },
  {
    tanggal: "2026-09-10",
    detailPekerjaan: "Ganti ban depan kiri",
    pelaksana: "Bengkel Resmi Toyota Mamuju",
  },
];

// -----------------------------------------------------------------------------
// 6. NOTIFICATIONS
// -----------------------------------------------------------------------------

export type TipeNotifikasi = "info" | "warning" | "danger" | "success";

export interface Notifikasi {
  id: string;
  judul: string;
  pesan: string;
  tipe: TipeNotifikasi;
  dibaca: boolean;
  tanggal: string;
}

export const notifikasiList: Notifikasi[] = [
  {
    id: "ntf-001",
    judul: "Laporan Kerusakan Baru",
    pesan: "RBB SAR Rescue Boat mengalami kebocoran halus pada lambung. Status: Menunggu Verifikasi.",
    tipe: "warning",
    dibaca: false,
    tanggal: "2026-09-25T08:30:00",
  },
  {
    id: "ntf-002",
    judul: "Peminjaman Aset",
    pesan: "Sepeda Motor Kawasaki KLX 230 (B 3184 PKQ) dipinjam oleh Hasril untuk operasi Binanga.",
    tipe: "info",
    dibaca: false,
    tanggal: "2026-09-22T10:15:00",
  },
  {
    id: "ntf-003",
    judul: "Maintenance Kendaraan",
    pesan: "Rescue Truck ISUZU (DC 8982) sedang dalam maintenance di bengkel. Estimasi selesai 2 Oktober 2026.",
    tipe: "warning",
    dibaca: true,
    tanggal: "2026-09-27T09:00:00",
  },
  {
    id: "ntf-004",
    judul: "Verifikasi Disetujui",
    pesan: "Laporan kerusakan RIB Kelas I telah disetujui oleh Verifikator.",
    tipe: "success",
    dibaca: true,
    tanggal: "2026-09-20T14:45:00",
  },
  {
    id: "ntf-005",
    judul: "EWS Ticket Tinggi",
    pesan: "Out Boat Motor Yamaha F300 DET mengalami tekanan oli tidak stabil. Segera tindak lanjuti!",
    tipe: "danger",
    dibaca: false,
    tanggal: "2026-09-26T16:20:00",
  },
  {
    id: "ntf-006",
    judul: "Aset Kembali Standby",
    pesan: "Kapal SAR Kelas II telah selesai dikalibrasi navigasinya dan kembali standby.",
    tipe: "success",
    dibaca: true,
    tanggal: "2026-09-08T11:30:00",
  },
];

// -----------------------------------------------------------------------------
// 7. ACTIVITY LOG / AUDIT TRAIL
// -----------------------------------------------------------------------------

export interface LogAktivitas {
  id: string;
  userId: string;
  aksi: string;
  target: string;
  tanggal: string;
  detail: string;
}

export const logAktivitas: LogAktivitas[] = [
  {
    id: "log-001",
    userId: "199709262022031001",
    aksi: "UPDATE_JURNAL_SIAGA",
    target: "Jurnal Siaga Rutin",
    tanggal: "2026-10-08T17:00:00",
    detail: "Jurnal Siaga Rutin 8 Oktober 2026 diperbarui (Shift Pagi)",
  },
  {
    id: "log-002",
    userId: "198212022007121002",
    aksi: "SETOR_CHECKLIST",
    target: "Checklist RIB 12M",
    tanggal: "2026-10-08T08:30:00",
    detail: "Checklist RIB Kelas I jam 08.00 disetor, semua item OK",
  },
  {
    id: "log-003",
    userId: "198102142005021001",
    aksi: "UPDATE_LOGBOOK",
    target: "Logbook Motor",
    tanggal: "2026-10-08T09:00:00",
    detail: "Logbook Sepeda Motor Kawasaki KLX 230 (B 3184 PKQ) diperiksa harian",
  },
  {
    id: "log-004",
    userId: "198807022022031001",
    aksi: "UPDATE_CHECKLIST",
    target: "Checklist Mobil",
    tanggal: "2026-10-07T16:00:00",
    detail:
      "Checklist harian Rescue Truck ISUZU disetor. Rem, lampu, dan kelistrikan dalam kondisi baik",
  },
  {
    id: "log-005",
    userId: "199709262022031001",
    aksi: "ABSENSI_SIAGA",
    target: "Absensi Shift",
    tanggal: "2026-10-07T07:00:00",
    detail: "Absensi shift pagi, 6 personel hadir, 0 tidak hadir",
  },
  {
    id: "log-006",
    userId: "198212022007121002",
    aksi: "SETOR_CHECKLIST",
    target: "Checklist RIB Kelas I",
    tanggal: "2026-10-07T08:15:00",
    detail: "Checklist harian RIB Kelas I. Lambung OK, pompa OK",
  },
  {
    id: "log-007",
    userId: "199810212022032001",
    aksi: "UPDATE_LOGBOOK",
    target: "Logbook Mobil",
    tanggal: "2026-10-06T10:00:00",
    detail: "Logbook Rescue Truck ISUZU (DC 8982), kembali dari bengkel, status Standby",
  },
  {
    id: "log-008",
    userId: "199709262022031001",
    aksi: "UPDATE_JURNAL_SIAGA",
    target: "Jurnal Siaga Rutin",
    tanggal: "2026-10-06T17:00:00",
    detail: "Jurnal Siaga Rutin 6 Oktober 2026. Shift Sore, kondisi normal",
  },
  {
    id: "log-009",
    userId: "198807022022031001",
    aksi: "SETOR_CHECKLIST",
    target: "Checklist Mobil",
    tanggal: "2026-10-05T09:00:00",
    detail: "Checklist mobil operasional. Lampu, klakson, dan radio komunikasi OK",
  },
  {
    id: "log-010",
    userId: "198212022007121002",
    aksi: "PEMANASAN_RIB",
    target: "RIB Kelas I",
    tanggal: "2026-10-05T07:30:00",
    detail: "Pemanasan mesin RIB Kelas I. RPM stabil, oli cukup, BBM 80%",
  },
  {
    id: "log-011",
    userId: "198102142005021001",
    aksi: "ABSENSI_SIAGA",
    target: "Absensi Shift",
    tanggal: "2026-10-04T07:00:00",
    detail: "Absensi shift pagi, 5 personel hadir, 1 cuti",
  },
  {
    id: "log-012",
    userId: "199709262022031001",
    aksi: "SETOR_CHECKLIST",
    target: "Checklist Selam",
    tanggal: "2026-10-04T08:00:00",
    detail: "Inspeksi peralatan selam. Tabung 200 bar, regulator OK",
  },
];

// -----------------------------------------------------------------------------
// 7b. RIWAYAT OPERASI (Event Log — bukan statistik)
// -----------------------------------------------------------------------------

export type HasilOperasi = "Berhasil" | "Sebagian Berhasil" | "Tidak Berhasil";

export interface RiwayatOperasi {
  id: string;
  tanggal: string;
  jenis: string;
  lokasi: string;
  durasi: string;
  personel: number;
  hasil: HasilOperasi;
  /**
   * Ringkasan tambahan (opsional). Wajib string agar bisa di-cast ke
   * bentuk `RiwayatOperasiMapped` saat dipakai fallback di halaman
   * laporan /pimpinan.
   */
  keterangan: string;
  /** FK → logbook_perjalanan(id); sumber operasi bila di-generate dari logbook. */
  logbookId?: string;
}

/**
 * Data contoh (seed) riwayat operasi — dipakai untuk:
 *  1. Mengisi tabel `public.riwayat_operasi` di database (lihat
 *     `scripts/generate-seed-sql.mjs`),
 *  2. Fallback halaman /pimpinan/laporan saat database kosong,
 *     sehingga kartu "Riwayat Operasi" tetap terbaca sebagai contoh.
 *
 * Data sengaja dibuat realistis untuk Kantor SAR Mamuju (Sulawesi Barat).
 */
export const riwayatOperasi: RiwayatOperasi[] = [
  {
    id: "op-001",
    tanggal: "2026-11-05",
    jenis: "Evakuasi Korban Tenggelam",
    lokasi: "Desa Binanga, Mamuju",
    durasi: "4 jam",
    personel: 6,
    hasil: "Berhasil",
    keterangan:
      "1 korban dievakuasi selamat. Tim menggunakan RIB 12M dan peralatan selam.",
  },
  {
    id: "op-002",
    tanggal: "2026-10-18",
    jenis: "Pencarian Korban Hilang",
    lokasi: "Pantai Karampuang, Mamuju",
    durasi: "6 jam",
    personel: 8,
    hasil: "Sebagian Berhasil",
    keterangan:
      "Korban ditemukan di area pantai selatan. Koordinasi dengan nelayan lokal. Masih dalam proses identifikasi.",
  },
  {
    id: "op-003",
    tanggal: "2026-09-15",
    jenis: "Latihan Siaga SAR",
    lokasi: "Kantor SAR Mamuju",
    durasi: "3 jam",
    personel: 12,
    hasil: "Berhasil",
    keterangan:
      "Latihan rutin bulanan. Simulasi evakuasi korban di area perairan dangkal.",
  },
  {
    id: "op-004",
    tanggal: "2026-08-22",
    jenis: "Evakuasi Medis Darurat",
    lokasi: "Pegunungan Marisa, Mamasa",
    durasi: "5 jam",
    personel: 4,
    hasil: "Berhasil",
    keterangan:
      "Jalur evakuasi dari ketinggian 2.500 mdpl. Koordinasi dengan RSUD Mamuju.",
  },
  {
    id: "op-005",
    tanggal: "2026-07-30",
    jenis: "Pencarian & Penyelamatan",
    lokasi: "Sungai Malili, Mamuju Tengah",
    durasi: "8 jam",
    personel: 10,
    hasil: "Tidak Berhasil",
    keterangan:
      "Korban belum ditemukan. Henti pencarian sementara karena cuaca buruk, dilanjutkan keesokan harinya.",
  },
  {
    id: "op-006",
    tanggal: "2026-06-12",
    jenis: "Evakuasi Korban Banjir",
    lokasi: "Kec. Kalukku Mamasa",
    durasi: "2 jam",
    personel: 5,
    hasil: "Berhasil",
    keterangan:
      "3 keluarga dievakuasi ke tempat pengungsian. Menggunakan perahu karet.",
  },
  {
    id: "op-007",
    tanggal: "2026-05-03",
    jenis: "Latihan Siaga SAR",
    lokasi: "Lapangan Kantor SAR Mamuju",
    durasi: "4 jam",
    personel: 15,
    hasil: "Berhasil",
    keterangan:
      "Simulasi gempa bumi & tsunami. Evaluasi: respon tim 45 menit, target tercapai.",
  },
  {
    id: "op-008",
    tanggal: "2026-03-25",
    jenis: "Pencarian Korban Hiking",
    lokasi: "Gunung Rantemario, Mamasa",
    durasi: "12 jam",
    personel: 6,
    hasil: "Berhasil",
    keterangan:
      "2 pendaki terjebak di ketinggian 3.200 mdpl. Dievakuasi dengan teknik descender.",
  },
  {
    id: "op-009",
    tanggal: "2026-02-14",
    jenis: "Evakuasi Medis Darurat",
    lokasi: "Pulau Karama, Mamuju Utara",
    durasi: "6 jam",
    personel: 4,
    hasil: "Sebagian Berhasil",
    keterangan:
      "Jalur evakuasi dari perairan terbuka. 2 korban berhasil dipulangkan, 1 dalam perawatan intensif.",
  },
  {
    id: "op-010",
    tanggal: "2025-11-20",
    jenis: "Pencarian & Penyelamatan",
    lokasi: "Teluk Mamuju",
    durasi: "10 jam",
    personel: 12,
    hasil: "Berhasil",
    keterangan:
      "3 nelayan karam di perairan dangkal. Semua korban berhasil dievakuasi selamat.",
  },
];


// -----------------------------------------------------------------------------
// 8. READINESS STATS (Dashboard Eksekutif)
// -----------------------------------------------------------------------------

export const readinessStats: ReadinessStats = hitungReadinessStats(asetList);

// -----------------------------------------------------------------------------
// 9. COMPLIANCE RANKING (Halaman Audit)
// -----------------------------------------------------------------------------

export interface ComplianceRanking {
  personelId: string;
  nama: string;
  telatKembali: number;
  abaikanChecklist: number;
  skorKepatuhan: number;
}

export const complianceRanking: ComplianceRanking[] = [
  {
    personelId: "199709262022031001",
    nama: "Fajar Farial",
    telatKembali: 0,
    abaikanChecklist: 0,
    skorKepatuhan: 100,
  },
  {
    personelId: "198212022007121002",
    nama: "Hasril",
    telatKembali: 1,
    abaikanChecklist: 0,
    skorKepatuhan: 95,
  },
  {
    personelId: "198807022022031001",
    nama: "Ahmad Aidid",
    telatKembali: 1,
    abaikanChecklist: 1,
    skorKepatuhan: 88,
  },
  {
    personelId: "198102142005021001",
    nama: "Ardiansyah",
    telatKembali: 2,
    abaikanChecklist: 1,
    skorKepatuhan: 80,
  },
  {
    personelId: "200006042025061006",
    nama: "Oky Juneva Marsel",
    telatKembali: 3,
    abaikanChecklist: 2,
    skorKepatuhan: 70,
  },
];

// -----------------------------------------------------------------------------
// 11. LOGBOOK PERJALANAN
// -----------------------------------------------------------------------------

export const logbookPerjalananList: LogbookPerjalanan[] = [
  {
    id: "lp-01",
    tanggal: "2026-10-08",
    jamBerangkat: "08:00",
    jamKembali: "10:30",
    rute: "Dermaga Mamuju - Perairan Mamuju",
    tujuan: "Patroli rutin",
    kategoriUnit: "RIB",
    jenisUnit: "Rigid Inflatable Boat (RIB) Kelas I Vektor RIB 1100",
    nahkoda: "Fajar Farial",
    jumlahPersonel: 4,
    bbmSebelum: "90%",
    bbmSesudah: "75%",
    status: "Selesai",
    enduranceAwal: "76:30",
    enduranceAkhir: "63:45",
    tanggalSimpan: "2026-10-08T08:00:00",
    tanggalLengkap: "2026-10-08T10:30:00",
    catatan: "Kondisi laut normal, tidak ada insiden",
  },
  {
    id: "lp-02",
    tanggal: "2026-10-08",
    jamBerangkat: "11:00",
    jamKembali: "13:00",
    rute: "Perairan Mamuju - Pantai Karampuang",
    tujuan: "Sosialisasi SAR",
    kategoriUnit: "RIB",
    jenisUnit: "Rigid Inflatable Boat (RIB) Kelas I Sea First",
    nahkoda: "Hasril",
    jumlahPersonel: 5,
    bbmSebelum: "85%",
    bbmSesudah: "65%",
    status: "Selesai",
    enduranceAwal: "63:45",
    enduranceAkhir: "55:15",
    tanggalSimpan: "2026-10-08T11:00:00",
    tanggalLengkap: "2026-10-08T13:00:00",
    catatan: "Sosialisasi keselamatan pantai kepada nelayan",
  },
  {
    id: "lp-03",
    tanggal: "2026-10-07",
    jamBerangkat: "09:00",
    jamKembali: "12:00",
    rute: "Dermaga Mamuju - Perairan Binanga",
    tujuan: "Operasi evakuasi",
    kategoriUnit: "RIB",
    jenisUnit: "Rigid Inflatable Boat (RIB) Kelas I Vektor RIB 1100",
    nahkoda: "Ahmad Aidid",
    jumlahPersonel: 6,
    bbmSebelum: "95%",
    bbmSesudah: "60%",
    status: "Selesai",
    enduranceAwal: "82:00",
    enduranceAkhir: "58:30",
    tanggalSimpan: "2026-10-07T09:00:00",
    tanggalLengkap: "2026-10-07T12:00:00",
    catatan: "Evakuasi korban tenggelam, 2 orang selamat",
  },
  {
    id: "lp-04",
    tanggal: "2026-10-07",
    jamBerangkat: "14:00",
    jamKembali: "16:00",
    rute: "Perairan Mamuju - Pos Pantai",
    tujuan: "Patroli pantai",
    kategoriUnit: "RIB",
    jenisUnit: "Rigid Inflatable Boat (RIB) Kelas I Sea First",
    nahkoda: "Ardiansyah",
    jumlahPersonel: 3,
    bbmSebelum: "80%",
    bbmSesudah: "70%",
    status: "Selesai",
    enduranceAwal: "70:15",
    enduranceAkhir: "66:45",
    tanggalSimpan: "2026-10-07T14:00:00",
    tanggalLengkap: "2026-10-07T16:00:00",
    catatan: "Pantai ramai pengunjung, kondisi aman",
  },
  {
    id: "lp-05",
    tanggal: "2026-10-06",
    jamBerangkat: "08:30",
    jamKembali: "11:30",
    rute: "Dermaga Mamuju - Perairan Mamuju",
    tujuan: "Latihan SAR",
    kategoriUnit: "RIB",
    jenisUnit: "Rigid Inflatable Boat (RIB) Kelas I Vektor RIB 1100",
    nahkoda: "Medline",
    jumlahPersonel: 8,
    bbmSebelum: "100%",
    bbmSesudah: "70%",
    status: "Selesai",
    enduranceAwal: "90:00",
    enduranceAkhir: "72:30",
    tanggalSimpan: "2026-10-06T08:30:00",
    tanggalLengkap: "2026-10-06T11:30:00",
    catatan: "Latihan teknik penyelamatan korban di air",
  },
  {
    id: "lp-06",
    tanggal: "2026-10-09",
    jamBerangkat: "08:00",
    jamKembali: "",
    rute: "Dermaga Mamuju - Perairan Mamuju",
    tujuan: "Patroli rutin",
    kategoriUnit: "RIB",
    jenisUnit: "Rigid Inflatable Boat (RIB) Kelas I Sea First",
    nahkoda: "Muhammad Makbul N",
    jumlahPersonel: 4,
    bbmSebelum: "88%",
    bbmSesudah: "",
    status: "Sedang Digunakan",
    enduranceAwal: "78:15",
    enduranceAkhir: "",
    tanggalSimpan: "2026-10-09T08:00:00",
    catatan: "Sedang dalam perjalanan",
  },
  {
    id: "lp-07",
    tanggal: "2026-10-09",
    jamBerangkat: "14:00",
    jamKembali: "",
    rute: "Perairan Mamuju - Pos Pantai",
    tujuan: "Patroli sore",
    kategoriUnit: "RIB",
    jenisUnit: "Rigid Inflatable Boat (RIB) Kelas I Vektor RIB 1100",
    nahkoda: "Oky Juneva Marsel",
    jumlahPersonel: 3,
    bbmSebelum: "85%",
    bbmSesudah: "",
    status: "Sedang Digunakan",
    enduranceAwal: "80:00",
    enduranceAkhir: "",
    tanggalSimpan: "2026-10-09T14:00:00",
    catatan: "Dijadwalkan untuk shift sore",
  },
  // ─── LOGBOOK ARMADA BESAR: KAPAL (KN SAR) & RBB ─────────────────────────────
  // Endurance diisi untuk semua armada laut. Status "Selesai" berarti endurance
  // akhir tercatat; selama "Berlangsung"/"Dijadwalkan" endurance akhir kosong.

  // Kapal SAR Kelas II — kapal khusus SAR
  {
    id: "lp-11",
    tanggal: "2026-10-10",
    jamBerangkat: "08:00",
    jamKembali: "10:30",
    rute: "Dermaga Mamuju - Perairan Mamuju - Pantai Karampuang",
    tujuan: "Patroli laut dan pengamatan korban",
    kategoriUnit: "Kapal",
    jenisUnit: "Kapal SAR Kelas II Kapal Penyelamatan (Rescue Boat)",
    nahkoda: "Mahmud Afandi",
    jumlahPersonel: 6,
    bbmSebelum: "88%",
    bbmSesudah: "74%",
    enduranceAwal: "80:00",
    enduranceAkhir: "70:15",
    status: "Selesai",
    tanggalSimpan: "2026-10-10T08:00:00",
    tanggalLengkap: "2026-10-10T10:30:00",
    catatan: "Pantai Karampuang, tinggi gelombang 1,5 meter. Kapal beroperasi normal.",
  },
  {
    id: "lp-12",
    tanggal: "2026-10-09",
    jamBerangkat: "14:00",
    jamKembali: "16:45",
    rute: "Dermaga Mamuju - Perairan Teluk Mamuju",
    tujuan: "Sosialisasi kesiapsiagaan SAR",
    kategoriUnit: "Kapal",
    jenisUnit: "Kapal SAR Kelas II Kapal Penyelamatan (Rescue Boat)",
    nahkoda: "Muhammad Makbul N",
    jumlahPersonel: 5,
    bbmSebelum: "82%",
    bbmSesudah: "71%",
    enduranceAwal: "74:30",
    enduranceAkhir: "66:00",
    status: "Selesai",
    tanggalSimpan: "2026-10-09T14:00:00",
    tanggalLengkap: "2026-10-09T16:45:00",
    catatan: "Sosialisasi kepada manager desa dan BM bersudara.",
  },
  {
    id: "lp-13",
    tanggal: "2026-10-11",
    jamBerangkat: "",
    jamKembali: "",
    rute: "Dermaga Mamuju - Perairan Mamuju",
    tujuan: "Patroli rutin",
    kategoriUnit: "Kapal",
    jenisUnit: "Kapal SAR Kelas II Kapal Penyelamatan (Rescue Boat)",
    nahkoda: "Fajar Farial",
    jumlahPersonel: 6,
    bbmSebelum: "90%",
    bbmSesudah: "",
    enduranceAwal: "86:15",
    enduranceAkhir: "",
    status: "Menunggu Penggunaan",
    tanggalSimpan: "2026-10-11T07:00:00",
    catatan: "Shift pagi, menunggu konfirmasi cuaca.",
  },

  // RBB 309 MAMUJU — rubber boat
  {
    id: "lp-14",
    tanggal: "2026-10-10",
    jamBerangkat: "09:00",
    jamKembali: "11:15",
    rute: "Dermaga Mamuju - Perairan Mamuju",
    tujuan: "Evakuasi korban tenggelam",
    kategoriUnit: "RIB",
    jenisUnit: "RBB 309 MAMUJU",
    nahkoda: "Ahmad Aidid",
    jumlahPersonel: 4,
    bbmSebelum: "95%",
    bbmSesudah: "68%",
    enduranceAwal: "84:00",
    enduranceAkhir: "61:45",
    status: "Selesai",
    tanggalSimpan: "2026-10-10T09:00:00",
    tanggalLengkap: "2026-10-10T11:15:00",
    catatan: "Satu korban tenggelam berhasil dievakuasi ke klinik terdekat.",
  },
  {
    id: "lp-15",
    tanggal: "2026-10-09",
    jamBerangkat: "15:30",
    jamKembali: "17:00",
    rute: "Perairan Mamuju - Pulau Kecil",
    tujuan: "Patroli pulau",
    kategoriUnit: "RIB",
    jenisUnit: "RBB 309 MAMUJU",
    nahkoda: "Ardiansyah",
    jumlahPersonel: 3,
    bbmSebelum: "78%",
    bbmSesudah: "72%",
    enduranceAwal: "70:00",
    enduranceAkhir: "65:30",
    status: "Selesai",
    tanggalSimpan: "2026-10-09T15:30:00",
    tanggalLengkap: "2026-10-09T17:00:00",
    catatan: "Patroli normal, tidak ada kelainan.",
  },
  {
    id: "lp-16",
    tanggal: "2026-10-11",
    jamBerangkat: "08:30",
    jamKembali: "",
    rute: "Dermaga Mamuju - Perairan Mamuju",
    tujuan: "Pemeriksaan RBB",
    kategoriUnit: "RIB",
    jenisUnit: "RBB 309 MAMUJU",
    nahkoda: "Agustang",
    jumlahPersonel: 3,
    bbmSebelum: "88%",
    bbmSesudah: "",
    enduranceAwal: "78:30",
    enduranceAkhir: "",
    status: "Sedang Digunakan",
    tanggalSimpan: "2026-10-11T08:30:00",
    catatan: "Pemeriksaan RBB sebelum operasi hari ini",
  },

  // ─── LOGBOOK DARAT (Mobil & Motor) ──────────────────────────────────────────
  {
    id: "lp-08",
    tanggal: "2026-10-08",
    jamBerangkat: "07:30",
    jamKembali: "11:00",
    rute: "Kantor SAR Mamuju - Desa Binanga",
    tujuan: "Distribusi logistik bantuan",
    kategoriUnit: "Mobil",
    jenisUnit: "Rescue Truck ISUZU (DC 8982)",
    nahkoda: "Hasril",
    jumlahPersonel: 3,
    bbmSebelum: "90%",
    bbmSesudah: "55%",
    kmSebelum: "45230",
    kmSesudah: "45312",
    status: "Selesai",
    tanggalSimpan: "2026-10-08T07:30:00",
    tanggalLengkap: "2026-10-08T11:00:00",
    catatan: "Jalan menuju Desa Binanga berlubang, perlu hati-hati pada KM 67-69",
  },
  {
    id: "lp-09",
    tanggal: "2026-10-07",
    jamBerangkat: "09:00",
    jamKembali: "12:30",
    rute: "Kantor SAR Mamuju - Pantai Karampuang",
    tujuan: "Survey lokasi sosialisasi",
    kategoriUnit: "Motor",
    jenisUnit: "Sepeda Motor KAWASAKI KLX 230 (B 3184 PKQ)",
    nahkoda: "Ardiansyah",
    jumlahPersonel: 1,
    bbmSebelum: "80%",
    bbmSesudah: "50%",
    kmSebelum: "12450",
    kmSesudah: "12520",
    status: "Selesai",
    tanggalSimpan: "2026-10-07T09:00:00",
    tanggalLengkap: "2026-10-07T12:30:00",
    catatan: "Akses jalan ke pantai cukup baik, kondisi motor normal",
  },
  {
    id: "lp-10",
    tanggal: "2026-10-09",
    jamBerangkat: "13:00",
    jamKembali: "",
    rute: "Kantor SAR Mamuju - Kecamatan Kalukku",
    tujuan: "Evakuasi korban banjir",
    kategoriUnit: "Mobil",
    jenisUnit: "Rescue Truck ISUZU (DC 8982)",
    nahkoda: "Medline",
    jumlahPersonel: 5,
    bbmSebelum: "100%",
    bbmSesudah: "",
    kmSebelum: "45312",
    kmSesudah: "",
    status: "Sedang Digunakan",
    tanggalSimpan: "2026-10-09T13:00:00",
    catatan: "Operasi evakuasi pasca banjir di Kalukku",
  },
];

// -----------------------------------------------------------------------------
// 12. CHECKLIST HARIAN (HASIL PENGECEKAN)
// -----------------------------------------------------------------------------

export const checklistHarianList: ChecklistHarian[] = [
  // ─── CHECKLIST PERALATAN TANPA TEMPLATE (INPUT MANUAL) ─────────────────────
  // Mesin tempel/outboard belum punya form template khusus, jadi itemnya ditulis
  // sendiri oleh pemeriksa. `templateId` dikosongkan sebagai penanda mode manual.

  {
    id: "manual-001",
    tanggal: "2026-10-09",
    unit: "Out Boat Motor Yamaha E40 JMHL",
    jenisUnit: "Perahu",
    pemeriksa: "Hasril",
    status: "Lengkap",
    itemChecked: 3,
    itemTotal: 3,
    items: [
      { label: "Mesin tempel dan baling-baling", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Sistem bahan bakar tidak bocor", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Tali pengaman mesin terpasang", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
    catatan: "Mesin tempel siap dipakai",
  },
  {
    id: "manual-002",
    tanggal: "2026-10-08",
    unit: "Out Boat Motor YAMAHA 40 PK ENDURO",
    jenisUnit: "Perahu",
    pemeriksa: "Ahmad Aidid",
    status: "Belum Lengkap",
    itemChecked: 2,
    itemTotal: 3,
    items: [
      { label: "Busi dan kabel pengapian", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Pompa air pendingin", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kondisi tangki bahan bakar", wajib: true, kondisi: "Belum Diperiksa", keterangan: "" },
    ],
    catatan: "Kondisi tangki bahan bakar perlu dicek sebelum operasi",
  },

  // ─── CHECKLIST ARMADA DARI FORM FISIK ───────────────────────────────────────

  {
    id: "arm-001",
    tanggal: "2026-10-10",
    unit: "Sepeda Motor KAWASAKI KLX 230 (B 3184 PKQ)",
    jenisUnit: "Motor",
    templateId: "arm-motor-mingguan",
    pemeriksa: "Ardiansyah",
    status: "Belum Lengkap",
    itemChecked: 17,
    itemTotal: 19,
    items: [
      { label: "Level Oli Mesin", wajib: true, kondisi: "Rusak Ringan", keterangan: "Oli sudah encer, perlu diganti" },
      { label: "Kondisi Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Tekanan Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Keausan", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Rantai Penggerak", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Baut Mur dan Pengencangan", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Stang (Bergerak Lancar)", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Level Minyak Rem", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kampas Rem", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kerja Gas", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Tuas Kopling", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Klakson", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Lampu Depan", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Lampu Belakang / Rem", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Lampu Sein", wajib: true, kondisi: "Rusak Ringan", keterangan: "Lampu sein kanan mati" },
      { label: "Engine Stop Switch", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Standar Samping", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Indikator Spedometer", wajib: true, kondisi: "Belum Diperiksa", keterangan: "" },
      { label: "Kaca Spion", wajib: true, kondisi: "Belum Diperiksa", keterangan: "" },
    ],
    catatan: "Level oli mesin perlu diganti, lampu sein kanan mati",
  },
  {
    id: "arm-002",
    tanggal: "2026-10-10",
    unit: "Rescue Truck ISUZU (DC 8982)",
    jenisUnit: "Mobil",
    templateId: "arm-mobil-harian",
    pemeriksa: "Ahmad Aidid",
    status: "Belum Lengkap",
    itemChecked: 32,
    itemTotal: 35,
    items: [
      { label: "Oli Mesin", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Oli Power Steering", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Fan Belt", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Tutup Radiator", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Level Minyak Rem / Kopling", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Radio Komunikasi", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Seat Belt (Sabuk Pengaman)", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Sirine & Lightbar", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Gerak Bebas Pedal Rem", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Gerak Bebas Kopling", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Gerak Bebas Pedal Gas", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Instrumen Indikator", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kemudahan Start Engine", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Langkah Tuas Rem Parkir", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Sapuan Wiper", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kaca Spion Dalam", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Level Cairan Washer", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Gerak Bebas Kemudi", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Klakson", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Power Window / Door Lock", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kunci Roda & Toolkit", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Lampu-Lampu", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Pegas Suspensi / Kaki-Kaki / Per Daun", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kebocoran / Tetesan Fluid", wajib: true, kondisi: "Belum Diperiksa", keterangan: "" },
      { label: "Kondisi Kaca-Kaca", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Wiper", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Saringan Bahan Bakar", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Rolling Door Compartment", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Engsel Pintu-Pintu", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kunci Pintu-Pintu", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Towing", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Tekanan Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Tapak dan Dinding Ban", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Keausan Ban", wajib: true, kondisi: "Belum Diperiksa", keterangan: "" },
      { label: "Pemasangan Velg", wajib: true, kondisi: "Belum Diperiksa", keterangan: "" },
    ],
    catatan: "Dua item belum diperiksa: Kebocoran/Tetesan Fluid dan Keausan Ban",
  },
  {
    id: "arm-003",
    tanggal: "2026-10-09",
    unit: "Kapal SAR Kelas II Kapal Penyelamatan (Rescue Boat)",
    jenisUnit: "Kapal",
    templateId: "arm-kapalar-harian",
    pemeriksa: "Ahmad Aidid",
    status: "Lengkap",
    itemChecked: 5,
    itemTotal: 5,
    items: [
      // Alat Navigasi & Komunikasi
      { label: "Alat Navigasi", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Alat Komunikasi", wajib: true, kondisi: "Baik", keterangan: "" },
      // Persentase BBM & Endurance
      { label: "Persentase BBM", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Endurance", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kecepatan Rata", wajib: true, kondisi: "Baik", keterangan: "" },
    ],
    catatan: "Semua 5 item utama dalam kondisi baik, kapal siap beroperasi",
  },
  {
    id: "arm-004",
    tanggal: "2026-10-09",
    unit: "Rigid Inflatable Boat (RIB) Kelas I Vektor RIB 1100",
    jenisUnit: "Perahu",
    templateId: "arm-rib-pemeliharaan",
    pemeriksa: "Ardiansyah",
    status: "Belum Lengkap",
    itemChecked: 23,
    itemTotal: 24,
    items: [
      // A. Pemanasan Mesin (Pra-Operasi)
      { label: "Pemanasan Mesin Rutin / Pra-Jalan", wajib: true, kondisi: "Baik", keterangan: "15 menit, 100% - mesin hangat optimal" },
      { label: "Indikator Mesin Aman Setelah Pemanasan", wajib: true, kondisi: "Baik", keterangan: "Mesin beroperasi normal, indikator aman" },
      // B. Pengoperasian Alut
      { label: "Jam Berangkat (WITA)", wajib: true, kondisi: "Baik", keterangan: "07:00 WITA" },
      { label: "Jam Kembali (WITA)", wajib: true, kondisi: "Baik", keterangan: "10:15 WITA - Patroli Alut / Misi SAR" },
      // C. Checklist & Pemantauan Pengisian BBM
      { label: "Sisa BBM Kemarin (Liter / % / Status)", wajib: true, kondisi: "Baik", keterangan: "50 L / 40% - Cukup" },
      { label: "Penambahan BBM (Liter / % / No. Struk)", wajib: true, kondisi: "Baik", keterangan: "60 L / 50% - No. Struk 0451/PU/2026" },
      { label: "Saldo Akhir BBM (Total Liter / % / Kondisi Tanki)", wajib: true, kondisi: "Baik", keterangan: "96 L / 80% - Cukup" },
      // D. Pemeliharaan alut RIB
      { label: "Tali Tros", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Lunas", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Ban Pelampung", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Deck", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Transom (Stand Mesin)", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Starting Engine", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kap Mesin Kanan", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Kap Mesin Kiri", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Karbulator", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Selang BBM", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Busi", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Dinamo Stater", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Dinamo Strom", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Hydraulic Mesin", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "Aki / Baterai", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "GPS Furuno", wajib: true, kondisi: "Baik", keterangan: "" },
      { label: "GPS Stracking", wajib: true, kondisi: "Belum Diperiksa", keterangan: "" },
    ],
    catatan: "Pemanasan mesin, pengoperasian, dan checklist BBM terisi lengkap. GPS Stracking belum diperiksa, perlu cek kelengkapan perangkat.",
  },
];

// Helper Functions
// -----------------------------------------------------------------------------

export function getChecklistHarianById(id: string): ChecklistHarian | undefined {
  return checklistHarianList.find((c) => c.id === id);
}

export function getChecklistTemplateById(id: string): ChecklistTemplate | undefined {
  return checklistTemplates.find((t) => t.id === id);
}

export function getLogbookPerjalananById(id: string): LogbookPerjalanan | undefined {
  return logbookPerjalananList.find((l) => l.id === id);
}

/**
 * Cari user berdasarkan **NIP** atau **`usr-XXX` placeholder**.
 *
 * Dual lookup: id NIP menjadi kunci standar; `usr-XXX` dipertahankan
 * untuk kompatibilitas data lama / transisi mock→DB. NIP di-normalisasi
 * (trim, buang spasi/titik/tengah-tarik).
 */
export function getUserById(id: string): User | undefined {
  if (!id) return undefined;
  const nipClean = id.replace(/[\s.\-_]/g, "");
  return (
    users.find((u) => u.id === id) ??
    users.find((u) => u.nip === nipClean)
  );
}

export function getAsetById(id: string): Aset | undefined {
  return asetList.find((a) => a.id === id);
}

// -----------------------------------------------------------------------------
// Mutasi Aset (mock)
// -----------------------------------------------------------------------------

/** Kode aset sudah dipakai aset lain? `exceptId` dipakai saat edit. */
export function isKodeAsetTerpakai(kode: string, exceptId?: string): boolean {
  const needle = kode.trim().toLowerCase();
  return asetList.some(
    (a) => a.id !== exceptId && a.kode.trim().toLowerCase() === needle
  );
}

/**
 * NUP sudah dipakai aset lain? `exceptId` dipakai saat edit.
 *
 * Dalam register BMN, NUP hanya unik di dalam satu **Kode Barang** — mis.
 * NUP `000001` boleh dipakai bersama oleh Sedan (3020101001) dan Kapal SAR
 * (3020303037). Karena itu pengecekan dibatasi pada kelompok kode barang yang
 * sama. Aset lama tanpa `kodeBarang` dibandingkan sesama aset tanpa kode barang.
 *
 * Pembandingan tidak sensitif pada nol depan (input "6" tetap tertangkap
 * sebagai "000006" — lihat {@link nupTampil}).
 */
export function isNupAsetTerpakai(
  nup: string,
  exceptId?: string,
  kodeBarang?: string
): boolean {
  const target = nupTampil(nup);
  if (!target) return false;
  return asetList.some(
    (a) =>
      a.id !== exceptId &&
      nupTampil(a.nup) === target &&
      (a.kodeBarang ?? "") === (kodeBarang ?? "")
  );
}

/** ID berikutnya untuk aset baru, mis. "ast-013". */
function nextAsetId(): string {
  const maks = asetList.reduce((acc, a) => {
    const nomor = Number(a.id.replace(/\D/g, ""));
    return Number.isFinite(nomor) ? Math.max(acc, nomor) : acc;
  }, 0);
  return `ast-${String(maks + 1).padStart(3, "0")}`;
}

/**
 * Tambah aset baru ke data mock. Otomatis membuat entri riwayat "Penetapan"
 * bertanggal sama dengan tanggal penetapan aset.
 *
 * TODO: ganti dengan INSERT ke tabel `aset`.
 */
export function tambahAset(input: InputAset): Aset {
  const aset: Aset = {
    ...input,
    id: nextAsetId(),
    gambar: "",
    riwayat: [
      {
        tanggal: input.tanggalPenetapan,
        aksi: "Penetapan",
        keterangan: `Aset ditetapkan sebagai BMN dengan kode ${input.kode}`,
        userId: input.penanggungJawab,
      },
    ],
  };
  asetList.unshift(aset);
  return aset;
}

/**
 * Perbarui data aset. `riwayatBaru` disisipkan di depan (riwayat tersusun dari
 * yang terbaru), dipakai form Edit bila tanggal penetapan atau status berubah.
 *
 * TODO: ganti dengan UPDATE ke tabel `aset`.
 */
export function updateAset(
  id: string,
  changes: Partial<InputAset>,
  riwayatBaru: RiwayatAset[] = []
): Aset | undefined {
  const aset = getAsetById(id);
  if (!aset) return undefined;
  Object.assign(aset, changes);
  if (riwayatBaru.length > 0) {
    aset.riwayat = [...riwayatBaru, ...aset.riwayat];
  }
  return aset;
}

/**
 * Ubah status aset sekaligus catat riwayatnya — dipakai aksi "Selesai
 * Digunakan" pada halaman detail. Aksi yang tercatat bisa disesuaikan.
 *
 * TODO: ganti dengan UPDATE ke tabel `aset` + INSERT ke `riwayat_aset`.
 */
export function ubahStatusAset(
  id: string,
  status: StatusAset,
  userId: string,
  keterangan: string,
  aksi: string = "Selesai Digunakan"
): Aset | undefined {
  const aset = getAsetById(id);
  if (!aset || aset.status === status) return aset;
  return updateAset(id, { status }, [
    { tanggal: todayISODate(), aksi, keterangan, userId },
  ]);
}

export const beritaAcaraList: BeritaAcara[] = [
  {
    id: "ba-001",
    tanggal: "2026-09-25",
    namaAset: "Rigid Inflatable Boat (RIB) Kelas I RBB SAR Rescue Boat",
    kodeAset: "3020303040-000007",
    nomor: "",
    asetId: "ast-034",
    tiketId: "ews-001",
    pengajuId: "1111111111111111",
    pengajuNama: "Muhammad Makbul N",
    pengajuJabatan: "Pengelola BMN",
    pelapor: "Muhammad Makbul N",
    pelaporJabatan: "Pengelola BMN",
    tanggalBuat: "2026-09-25",
    tanggalUpdate: "2026-09-26",
    status: "Diserahkan",
    kendala: [
      {
        label: "Lambung RIB",
        merk: "RBB SAR Rescue Boat",
        jumlah: "1 titik",
        keterangan: "Bocor halus pada sambungan, perlu ditambal permanen",
        sifat: "Ringan",
      },
      {
        label: "Katup Inflasi",
        merk: "Standar",
        jumlah: "1 pcs",
        keterangan: "Karet katup mulai getas, perlu diganti",
        sifat: "Ringan",
      },
    ],
    uraian:
      "Ditemukan kebocoran halus pada sambungan lambung RIB setelah operasi terakhir. Sudah dilakukan penambalan sementara; diusulkan ke tempat service untuk perbaikan permanen dan penggantian katup inflasi.",
    fotoBukti: [],
    keterangan: KETERANGAN_SERVICE_DEFAULT,
  },
  {
    id: "ba-002",
    tanggal: "2026-09-26",
    namaAset: "Out Boat Motor Yamaha F300 DET",
    kodeAset: "3020303004-000012",
    nomor: "",
    asetId: "ast-029",
    tiketId: "ews-006",
    pengajuId: "199810212022032001",
    pengajuNama: "Medline",
    pengajuJabatan: "Pengelola BMN",
    pelapor: "Medline",
    pelaporJabatan: "Pengelola BMN",
    tanggalBuat: "2026-09-26",
    tanggalUpdate: "2026-09-26",
    status: "Diserahkan",
    kendala: [
      {
        label: "Tekanan Oli Mesin",
        merk: "Yamaha F300 DET",
        jumlah: "1 unit",
        keterangan: "Tidak stabil pada putaran tinggi, perlu pemeriksaan",
        sifat: "Berat",
      },
    ],
    uraian:
      "Tekanan oli tidak stabil saat mesin diuji pada putaran tinggi. Mesin tidak boleh dioperasikan sebelum sistem pelumasan diperiksa dan dinyatakan layak oleh teknisi.",
    fotoBukti: [],
    keterangan: KETERANGAN_SERVICE_DEFAULT,
  },
];

/** ID berita acara berikutnya, mis. "ba-003". */
function nextBeritaAcaraId(): string {
  const maks = beritaAcaraList.reduce((acc, ba) => {
    const nomor = Number(ba.id.replace(/\D/g, ""));
    return Number.isFinite(nomor) ? Math.max(acc, nomor) : acc;
  }, 0);
  return `ba-${String(maks + 1).padStart(3, "0")}`;
}

/**
 * Tambah berita acara baru (status "Draf").
 *
 * TODO: ganti dengan INSERT ke tabel `berita_acara`.
 */
export function tambahBeritaAcara(
  input: Omit<
    BeritaAcara,
    "id" | "status" | "tanggalBuat" | "tanggalUpdate"
  > & {
    pengajuId?: string;
    pengajuNama?: string;
    pengajuJabatan?: string;
    tiketId?: string;
    checklistId?: string;
  }
): BeritaAcara {
  const hariIni = todayISODate();
  const ba: BeritaAcara = {
    ...input,
    id: nextBeritaAcaraId(),
    status: "Draf",
    tanggalBuat: hariIni,
    tanggalUpdate: hariIni,
  };
  beritaAcaraList.unshift(ba);
  return ba;
}

/** Ambil satu berita acara berdasarkan ID. */
export function getBeritaAcaraById(id: string): BeritaAcara | undefined {
  return beritaAcaraList.find((b) => b.id === id);
}

/** Ambil berita acara berdasarkan tiket terkait (bila ada). */
export function getBeritaAcaraByTiketId(tiketId: string): BeritaAcara | undefined {
  return beritaAcaraList.find((b) => b.tiketId === tiketId);
}

/** Ambil daftar berita acara per aset. */
export function getBeritaAcaraByAsetId(asetId: string): BeritaAcara[] {
  return beritaAcaraList.filter((b) => b.asetId === asetId);
}

/**
 * Ubah status berita acara sekaligus catat keputusan. Dipakai alur
 * penyerahan PJ dan persetujuan/penolakan BMN.
 *
 * TODO: ganti dengan UPDATE ke tabel `berita_acara`.
 */
export function ubahStatusBeritaAcara(
  id: string,
  status: StatusBeritaAcara,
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
  const ba = getBeritaAcaraById(id);
  if (!ba) return undefined;
  ba.status = status;
  ba.tanggalUpdate = todayISODate();
  if (extra.alasanPenolakan !== undefined)
    ba.alasanPenolakan = extra.alasanPenolakan;
  if (extra.keterangan !== undefined) ba.keterangan = extra.keterangan;
  if (extra.pengajuId !== undefined) ba.pengajuId = extra.pengajuId;
  if (extra.pengajuNama !== undefined) ba.pengajuNama = extra.pengajuNama;
  if (extra.pengajuJabatan !== undefined)
    ba.pengajuJabatan = extra.pengajuJabatan;
  if (extra.tiketId !== undefined) ba.tiketId = extra.tiketId;
  return ba;
}

/**
 * Perbarui isi berita acara (bagian yang diisi PJ): nomor, uraian, tabel
 * kendala, dan foto bukti. Dipakai saat form BA disimpan.
 *
 * TODO: ganti dengan UPDATE ke tabel `berita_acara`.
 */
export function ubahIsiBeritaAcara(
  id: string,
  isi: Partial<
    Pick<BeritaAcara, "nomor" | "uraian" | "kendala" | "fotoBukti" | "namaAset" | "kodeAset">
  >
): BeritaAcara | undefined {
  const ba = getBeritaAcaraById(id);
  if (!ba) return undefined;
  if (isi.nomor !== undefined) ba.nomor = isi.nomor;
  if (isi.uraian !== undefined) ba.uraian = isi.uraian;
  if (isi.kendala !== undefined) ba.kendala = isi.kendala;
  if (isi.fotoBukti !== undefined) ba.fotoBukti = isi.fotoBukti;
  if (isi.namaAset !== undefined) ba.namaAset = isi.namaAset;
  if (isi.kodeAset !== undefined) ba.kodeAset = isi.kodeAset;
  ba.tanggalUpdate = todayISODate();
  return ba;
}

/**
 * Cari aset dari teks unit pada form checklist/logbook — delegasi ke
 * {@link cariAsetDariJenisUnit} dengan prioritas identitas yang sama.
 *
 * @param unit   Teks unit dari form (kode, nama, "nama (polisi)", dst.).
 * @param asets  Daftar aset AKTIF dari database (Supabase). WAJIB dilempar
 *               pemanggil halaman — fallback daftar mock hanya untuk tes.
 */
export function cariAsetDmUnit(
  unit: string,
  asets: Aset[] = asetList
): Aset | undefined {
  return cariAsetDariJenisUnit(unit, asets) as Aset | undefined;
}

/** Aset yang menjadi tanggung jawab seorang pengguna. */
export function asetTanggungJawab(userId: string): Aset[] {
  return asetList.filter((a) => a.penanggungJawab === userId);
}
