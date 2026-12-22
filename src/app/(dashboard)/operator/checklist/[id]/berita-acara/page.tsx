"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  FileText,
  Printer,
  CheckCircle2,
  AlertTriangle,
  ImagePlus,
  X,
  Send,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, Label } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ekstrakItemRusak,
  tanggalTeks,
  angkaTeks,
  KETERANGAN_SERVICE_DEFAULT,
  type BeritaAcara,
  type BarisKendala,
  type UserRole,
} from "@/lib/domain-helpers";
import { getUserById } from "@/components/shared/mock-data";
import {
  DokumenBeritaAcara,
  susunButirAnalisa,
} from "@/components/shared/dokumen-berita-acara";
import "@/components/shared/berita-acara-print.css";
import {
  beritaAcaraByChecklist,
  beritaAcaraById,
  mulaiHidrasi,
  setAsetBeritaAcara,
  simpanIsiBeritaAcaraSupabase,
  serahkanBeritaAcaraSupabase,
  tambahBeritaAcaraSupabase,
  ubahIsiBeritaAcaraSupabase,
  ubahStatusBeritaAcaraSupabase,
} from "@/components/shared/berita-acara-store";
import {
  useSesiUser,
  jabatanUser,
  jabatanUserByNama,
} from "@/components/shared/use-session";
import { roleLabels } from "@/config/navigation";
import { useChecklistsCombined } from "@/components/shared/checklist-store";
import {
  useAsetById,
  useBeritaAcaraById,
  useSupabaseUsers,
} from "@/components/shared/use-supabase-data";
import { useQueryScope } from "@/components/shared/query-provider";
import {
  uploadFotoBukti,
  hapusFotoStorage,
  useResolvedMediaUrls,
} from "@/lib/storage-upload";
import { DataLoading, DataError } from "@/components/shared/data-state";
import { serahkanKerusakanAset } from "@/components/shared/db-writes";
import { cn } from "@/lib/utils";

const statusVariant: Record<
  BeritaAcara["status"],
  "warning" | "default" | "success" | "danger"
> = {
  Draf: "default",
  Diserahkan: "warning",
  Diproses: "default",
  Disetujui: "success",
  Ditolak: "danger",
};


export default function BeritaAcaraPage() {
  const params = useParams<{ id: string }>();
  const checklistId = params.id;
  return <BeritaAcaraPageContent key={checklistId} checklistId={checklistId} />;
}

function BeritaAcaraPageContent({ checklistId }: { checklistId: string }) {
  const router = useRouter();
  const ses = useSesiUser();

  // Checklist dari Supabase + tulisan sesi berjalan (in-memory), digabung.
  const { data: checklistList, loading, error, refetch } =
    useChecklistsCombined();
  const checklist = checklistList.find((c) => c.id === checklistId);

  // Aset terkait: HARUS dari asetId checklist (jangan cari nama — unit kembar bisa salah).
  // `asetLoading` dipakai gerbang pembuatan BA: membuat BA sebelum master
  // aset termuat menyimpan `asetId: ""` di database — aset lalu tak
  // terdeteksi di dropdown tiket BMN dan kartu monitor operator.
  const {
    data: asetDb,
    loading: asetTunggu,
  } = useAsetById(checklist?.asetId || undefined);
  const aset = asetDb;

  /**
   * Daftar user Supabase — dipakai untuk mencari PENANGGUNG JAWAB aset
   * (operator lapangan) sehingga berita acara selalu atas nama PJ,
   * bukan atas nama akun kantor yang mungkin melakukan checklist harian.
   */
  const { data: userSemua } = useSupabaseUsers();

  /**
   * PJ aset (operator lapangan). Berita acara SELALU dibuat atas nama
   * operator lapangan yang menjadi penanggung jawab aset — meskipun
   * yang menginput checklist harian adalah akun kantor.
   */
  const pjNip: string | undefined = aset?.penanggungJawab;
  const pjUser = pjNip ? userSemua.find((u) => u.nip === pjNip) : undefined;

  /**
   * Hak membuat / menyerahkan BA: HANYA operator lapangan yang menjadi
   * PENANGGUNG JAWAB aset. Akun kantor (akuntor), operator lain, dan
   * role yang tidak terkait PJ aset tidak boleh mengisi BA — walau
   * mereka boleh melihat status BA (bila sudah dibuat PJ).
   */
  const sayaPJValidasi =
    !!pjUser &&
    !!ses.id &&
    ses.id === pjUser.nip &&
    (ses.role === "OPERATOR_LAPANGAN" || ses.role === "ADMIN_IT");

  // ── State form ───────────────────────────────────────────────────────────
  const scope = useQueryScope();
  const [baId, setBaId] = useState("");
  const { data: baDetail } = useBeritaAcaraById(baId || undefined);
  const [nomor, setNomor] = useState("");
  const [uraian, setUraian] = useState("");
  const [fotoBuktiDraft, setFotoBuktiDraft] = useState<string[] | null>(null);
  const fotoBukti = useMemo(
    () => fotoBuktiDraft ?? baDetail?.fotoBukti ?? [],
    [fotoBuktiDraft, baDetail]
  );
  const fotoBuktiUrls = useResolvedMediaUrls(fotoBukti);
  const [kendala, setKendala] = useState<BarisKendala[]>([]);
  const [pesan, setPesan] = useState<string | null>(null);
  const [gagal, setGagal] = useState<string | null>(null);
  const [menyerahkan, setMenyerahkan] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const baSiap = useRef(false);

  const rusakItems = useMemo(
    () =>
      (checklist?.items ?? []).filter(
        (i) => i.kondisi === "Rusak Ringan" || i.kondisi === "Rusak Berat"
      ),
    [checklist]
  );
  const adaRusak = rusakItems.length > 0;

  // ── Siapkan berita acara (sekali, saat checklist TULIS) ───────────────
  // Kalau belum ada BA untuk checklist ini, buat otomatis dengan status
  // "Draf" supaya isinya bisa langsung diedit. Setelah diserahkan, statusnya
  // menjadi "Diserahkan". Side effect di-defer 0 agar render pertama bersih.
  //
  // Menunggu master aset (`asetTunggu = false`) sebelum membuat BA — BA yang
  // dibuat dulu tanpa aset akan tersimpan `aset_id = NULL` dan membuat
  // aset tak terdeteksi di dropdown tiket BMN & kartu monitor.
  useEffect(() => {
    if (!checklist || asetTunggu) return;
    const t = setTimeout(() => {
      if (baSiap.current) return;
      // Tunggu hidrasi Supabase — BA lama dari database jangan dibuat ulang.
      void mulaiHidrasi(scope).then(() => {
        if (baSiap.current) return;
        baSiap.current = true;

        const ada = beritaAcaraByChecklist(checklist.id);
        // SATU BA PER CHECKLIST: draf milik user ini (pengaju = NIP login)
        // atau draf yang belum pernah diserahkan (pengaju masih kosong —
        // milik pemeriksa checklist) harus selalu diadopsi dan diteruskan —
        // BUKAN membuat duplikat baru sekali lagi saat proses belum selesai.
        const sayaPemeriksa =
          !checklist.pemeriksaId || checklist.pemeriksaId === ses.id;
        const adopsiMilikSaya =
          ada &&
          (ada.pengajuId === ses.id ||
            (ada.status === "Draf" &&
              (!ada.pengajuId || sayaPemeriksa)));
        if (adopsiMilikSaya) {
          // SYNC: Selalu ambil item rusak terbaru dari checklist agar BA mengikuti
          // perubahan yang dibuat setelah BA pertama kali disimpan. Jika BA masih
          // kosong (belum ada kendala yang diinput), gunakan item checklist terbaru.
          const kendalaTerbaru = ekstrakItemRusak(checklist.items);
          setBaId(ada.id);
          setNomor(ada.nomor);
          setUraian(ada.uraian);
          if (ada.fotoBukti.length > 0) {
            setFotoBuktiDraft((prev) => prev ?? ada.fotoBukti);
          }
          // Gunakan kendala checklist terbaru - ini akan memaksa BA mengikuti
          // perubahan kondisi checklist (muncul/disembunyikan item rusak).
          setKendala(kendalaTerbaru.length > 0 ? kendalaTerbaru : (ada.kendala ?? []));
          return;
        }

        // BA checklist ini ada tapi milik pelapor lain yang masih/ sudah
        // diproses — JANGAN membuat salinan baru; tampilkan pemberitahuan
        // agar alur berjalan tunggal (satu BA aktif per checklist).
        if (ada) {
          setPesan(
            "Berita acara untuk checklist ini sudah ada dan sedang diproses pelapornya — tidak dapat diisi ulang."
          );
          return;
        }

        // Bukan milik user ini — buat BA baru untuk checklist ini.
        // BA SELALU atas nama PENANGGUNG JAWAB aset (operator lapangan),
        // bukan atas nama akun kantor / user login. Pelapor diambil dari
        // checklist harian (yang bisa diisi oleh akuntor / operator).
        const baru = tambahBeritaAcaraSupabase({
          tanggal: checklist.tanggal,
          namaAset: aset?.nama ?? checklist.unit,
          kodeAset: aset?.kode ?? "",
          nomor: "",
          asetId: aset?.id ?? "",
          checklistId: checklist.id,
          pengajuId: pjUser?.nip,
          pengajuNama: pjUser?.nama,
          pengajuJabatan: pjUser
            ? roleLabels[(pjUser.role ?? "OPERATOR_LAPANGAN") as UserRole]
            : undefined,
          pelapor: checklist.pemeriksa,
          pelaporJabatan:
            jabatanUser(checklist.pemeriksaId ?? "") === "Petugas"
              ? jabatanUserByNama(checklist.pemeriksa)
              : jabatanUser(checklist.pemeriksaId ?? ""),
          kendala: ekstrakItemRusak(checklist.items),
          fotoBukti: [],
          uraian: "",
          keterangan: KETERANGAN_SERVICE_DEFAULT,
        });
        setBaId(baru.id);
        setKendala(baru.kendala);
      });
    }, 0);
    return () => clearTimeout(t);
  }, [checklist, aset, ses, asetTunggu, scope, pjUser]);

  // ── Pulihkan BA lama yang tersimpan tanpa relasi aset ────────────────────
  // BA historis yang dibuat saat race (aset belum termuat) menyimpan
  // `aset_id = NULL` — dropdown tiket BMN & kartu monitor tak mengenali
  // asetnya. Begitu master aset termuat di halaman ini, tulis relasinya
  // (sekali per BA) lewat store — operator tidak perlu menunggu sesi baru.
  const asetDipulihkan = useRef<string | null>(null);
  useEffect(() => {
    if (!baId || !aset?.id) return;
    if (asetDipulihkan.current === baId) return;
    const ba = beritaAcaraById(baId);
    if (ba && !ba.asetId) {
      asetDipulihkan.current = baId;
      setAsetBeritaAcara(ba.id, aset.id, aset.nama, aset.kode);
    }
  }, [baId, aset]);

  // ── Handler ──────────────────────────────────────────────────────────────
  const handleFotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      void uploadFotoBukti(file, baId || checklistId)
        .then((refOrDataUrl) => {
          setFotoBuktiDraft((prev) => [...(prev ?? baDetail?.fotoBukti ?? []), refOrDataUrl]);
        })
        .catch(() => {
          setGagal("Sebagian foto gagal diproses.");
        });
    });
    // Reset input agar file yang sama bisa dipilih ulang.
    e.target.value = "";
  };

  const handleHapusFoto = (index: number) => {
    const targetRef = fotoBukti[index];
    if (targetRef) {
      void hapusFotoStorage(targetRef);
    }
    setFotoBuktiDraft((prev) =>
      (prev ?? baDetail?.fotoBukti ?? []).filter((_, i) => i !== index)
    );
  };

  const ubahBarisKendala = (
    index: number,
    perubahan: Partial<Pick<BarisKendala, "merk" | "jumlah" | "keterangan">>
  ) =>
    setKendala((prev) =>
      prev.map((k, i) => (i === index ? { ...k, ...perubahan } : k))
    );

  /** Simpan isi form ke berita acara (status tetap "Draf"). */
  const handleSimpanDraf = async () => {
    if (!baId) return;
    // BA yang sudah diserahkan dan masih dalam proses (Diserahkan/Diproses)
    // TIDAK boleh diisi ulang — BA menunggu keputusan KAKANSAR. BA Ditolak
    // tetap boleh diperbaiki (status dinormalkan kembali ke Draf).
    const baSaatIni = beritaAcaraById(baId);
    if (
      baSaatIni &&
      (baSaatIni.status === "Diserahkan" || baSaatIni.status === "Diproses")
    ) {
      setGagal(
        "Berita acara sudah diserahkan dan masih dalam proses — menunggu keputusan KAKANSAR. Tidak dapat diisi ulang saat ini."
      );
      return;
    }
    try {
      await ubahIsiBeritaAcaraSupabase(baId, { nomor, uraian, kendala, fotoBukti });
      await ubahStatusBeritaAcaraSupabase(baId, "Draf");
      setPesan("Berita acara disimpan sebagai draf.");
    } catch (e) {
      setGagal(
        e instanceof Error
          ? e.message
          : "Gagal menyimpan berita acara ke database"
      );
    }
  };

  /**
   * Serahkan BA ke Pengelola BMN + tandai status aset rusak (RPC).
   *
   * Alur (sesuai prosedur):
   *  1. Operator mengisi template BA → menyerahkan (status BA "Diserahkan",
   *     aset → "Rusak Ringan/Berat").
   *  2. Pengelola BMN mengisi nomor surat → BA "Diproses".
   *  3. KAKANSAR meng-acc / menolak BA (di halaman pimpinan).
   *  4. Setelah acc, Pengelola BMN membuat tiket maintenance.
   *
   * Oleh karena itu penyerahan TIDAK membuat tiket.
   * Keputusan pimpinan ada di alur berita acara (BMN → KAKANSAR → tiket maintenance), bukan usulan approval.
   */
  const handleSerahkan = async () => {
    if (!baId || !aset || menyerahkan) return;
    // BA yang sudah diserahkan & masih diproses tidak boleh diserahkan
    // ulang — alur tunggal: BMN isi nomor → KAKANSAR memutus.
    const baAktif = beritaAcaraById(baId);
    if (
      baAktif &&
      (baAktif.status === "Diserahkan" || baAktif.status === "Diproses")
    ) {
      setGagal(
        "Berita acara sudah diserahkan dan masih dalam proses. Tidak dapat diserahkan ulang."
      );
      return;
    }
    setMenyerahkan(true);
    setGagal(null);
    setPesan(null);

    // Simpan isi BA — JIKA database menolak (RLS/FK/koneksi), operator
    // melihat pesan gagal di layar, bukan sukses palsu.
    try {
      await simpanIsiBeritaAcaraSupabase(baId, {
        nomor,
        uraian,
        kendala,
        fotoBukti,
      });
    } catch (e) {
      setGagal(
        e instanceof Error
          ? e.message
          : "Gagal menyimpan isi berita acara ke database"
      );
      setMenyerahkan(false);
      return;
    }

    // Status aset langsung mencerminkan hasil pemeriksaan operator — jangan
    // menunggu keputusan pimpinan (kondisi "Maintenance" berjalan saat BA
    // di-setujui KAKANSAR).
    const adaBerat = kendala.some((k) => k.sifat === "Berat");
    if (kendala.length > 0) {
      try {
        // Lewat RPC SECURITY DEFINER — role operator tidak punya izin
        // UPDATE aset langsung, hanya penyerahan kerusakan yang diperbolehkan.
        await serahkanKerusakanAset(
          aset.id,
          adaBerat ? "Rusak Berat" : "Rusak Ringan",
          `Item rusak: ${kendala.map((k) => k.label).join(", ")}`
        );
      } catch (e) {
        setGagal(
          e instanceof Error
            ? e.message
            : "Gagal memperbarui status aset di database"
        );
        setMenyerahkan(false);
        return;
      }
    }

    // Ganti status BA menjadi "Diserahkan" — tulis DB di-await; gagal
    // ditampilkan, bukan diam. Pengaju SELALU operator lapangan PJ aset,
    // bukan user yang sedang login (akuntor / operator lain / admin).
    try {
      await serahkanBeritaAcaraSupabase(baId, {
        pengajuId: pjUser?.nip ?? ses.id,
        pengajuNama: pjUser?.nama ?? ses.nama,
        pengajuJabatan: pjUser
          ? roleLabels[(pjUser.role as never) ?? "OPERATOR_LAPANGAN"]
          : ses.jabatan,
        keterangan: KETERANGAN_SERVICE_DEFAULT,
      });
    } catch (e) {
      setGagal(
        e instanceof Error
          ? e.message
          : "Gagal menyerahkan berita acara ke database"
      );
      setMenyerahkan(false);
      return;
    }

    setPesan(
      "Berita acara diserahkan ke Pengelola BMN untuk pengisian nomor surat."
    );
    // Beri waktu pesan terbaca sebelum kembali ke detail checklist —
    // operator tidak punya akses ke /bmn/*.
    await new Promise((r) => setTimeout(r, 1200));
    router.push(`/operator/checklist/${checklistId}`);
  };

  // ── Data tampilan ────────────────────────────────────────────────────────
  const tglTeks = tanggalTeks(checklist?.tanggal ?? "");
  // Tanggal hari ditulis dalam kata (mis. "Lima") — mengikuti template acuan.
  const tanggalDokumen = tglTeks
    ? { ...tglTeks, tanggal: angkaTeks(Number(tglTeks.tanggal)) }
    : null;
  const pelaporNama = checklist?.pemeriksa ?? "-";
  const jabatanPJ = jabatanUser(checklist?.pemeriksaId ?? "");
  const pelaporJabatan =
    jabatanPJ === "Petugas"
      ? jabatanUserByNama(checklist?.pemeriksa ?? "")
      : jabatanPJ;
  // Penanggung jawab kendaraan (dari register BMN) — pihak yang menangani
  // tindak lanjut perbaikan saat ada item rusak pada checklist.
  const pjKendaraanNama = aset?.penanggungJawab
    ? getUserById(aset.penanggungJawab)?.nama ?? ""
    : "";
  const namaAset = aset?.nama ?? checklist?.unit ?? "-";
  // Butir "Hasil Pemeriksaan / Analisa" pada dokumen: uraian manual bila
  // diisi (satu baris = satu butir), jika tidak dibuat dari baris kendala.
  const butirAnalisa = useMemo(
    () => susunButirAnalisa(uraian, kendala),
    [uraian, kendala]
  );

  if (loading) {
    return <DataLoading label="Menyiapkan berita acara…" />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat checklist dari database"
      />
    );
  }

  if (!checklist) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <FileText className="h-12 w-12 text-slate-300" />
        <h1 className="text-xl font-bold text-slate-800">
          Checklist tidak ditemukan
        </h1>
        <p className="text-sm text-slate-500">
          Checklist dengan ID &quot;{checklistId}&quot; tidak tersedia.
        </p>
        <Link href="/operator/checklist">
          <Button variant="outline">Kembali ke Daftar Checklist</Button>
        </Link>
      </div>
    );
  }

  /**
   * Gerbang akses: hanya PENANGGUNG JAWAB aset (operator lapangan) yang
   * boleh mengisi & menyerahkan berita acara. Akun kantor / user lain
   * yang membuka halaman ini akan melihat pesan akses ditolak — walau
   * form tetap tersedia untuk admin IT (untuk intervensi).
   */
  const bolehIsiBA = sayaPJValidasi || ses.role === "ADMIN_IT";

  return (
    <div className="space-y-4 ba-page">
      {/* Page Header */}
      <div className="no-print flex items-center gap-3">
        <Link href={`/operator/checklist/${checklistId}`}>
          <Button variant="ghost" size="icon" aria-label="Kembali">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-lg font-bold text-slate-800">
            Pengisian Berita Acara
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Berita acara kerusakan — {checklist.unit}
          </p>
        </div>
      </div>

      {/* Info Pemeriksaan */}
      <Card className="no-print p-4">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-800">
            Data Pemeriksaan
          </h2>
          {baId && (
            <Badge variant={statusVariant[beritaAcaraById(baId)?.status ?? "Draf"]}>
              {beritaAcaraById(baId)?.status ?? "Draf"}
            </Badge>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Tanggal
            </p>
            <p className="text-sm font-medium text-slate-800">
              {checklist.tanggal}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Unit
            </p>
            <p className="text-sm font-medium text-slate-800">
              {checklist.unit}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Kode Aset
            </p>
            <p className="font-mono text-sm font-medium text-slate-800">
              {aset?.kode ?? "-"}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">
              Pelapor (PJ)
            </p>
            <p className="text-sm font-medium text-slate-800">{pelaporNama}</p>
            <p className="text-xs text-slate-500">{pelaporJabatan}</p>
          </div>
        </div>

        {sayaPJValidasi && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <p className="text-xs text-blue-800">
              Anda memvalidasi checklist ini sebagai{" "}
              <strong>Penanggung Jawab {namaAset}</strong> — tanda tangan /
              penyerahan Berita Acara akan tercantum atas nama Anda (PJ), bukan
              pemeriksa ({pelaporNama}).
            </p>
          </div>
        )}

        {adaRusak ? (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
            <p className="text-xs text-rose-800">
              <strong>{rusakItems.length} item</strong> berstatus rusak (Rusak
              Ringan/Berat) — wajib dilaporkan melalui berita acara. Tindak
              lanjut perbaikan menjadi tanggung jawab penanggung jawab
              kendaraan{pjKendaraanNama ? `: ${pjKendaraanNama}` : ""}.
            </p>
          </div>
        ) : (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
            <p className="text-xs text-emerald-800">
              Tidak ada item rusak pada checklist ini. Berita acara tidak
              diperlukan.
            </p>
          </div>
        )}

        {/*
         * Gerbang akses: hanya PJ aset (operator lapangan) + ADMIN_IT yang
         * boleh mengisi form. Akuntor / role lain hanya melihat info —
         * mereka tidak bisa membuat / menyerahkan BA.
         */}
        {!bolehIsiBA && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="text-xs text-amber-800">
                Berita acara untuk checklist ini hanya dapat diisi oleh{" "}
                <strong>{pjKendaraanNama || "penanggung jawab aset"}</strong>{" "}
                (operator lapangan) atau Admin IT.
              </p>
              <p className="mt-1 text-[11px] text-amber-700">
                Anda saat ini hanya dapat melihat status berita acara — form
                pengisian di bawah tidak tersedia untuk peran Anda.
              </p>
            </div>
          </div>
        )}
      </Card>

      {/* Form Berita Acara — hanya tampil untuk PJ aset / ADMIN_IT */}
      {adaRusak && bolehIsiBA && (
        <Card className="no-print">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Berita Acara Kerusakan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Nomor (ditulis Pengelola BMN setelah BA diserahkan) */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="nomor">Nomor Berita Acara</Label>
                <Input
                  id="nomor"
                  value={nomor}
                  disabled
                  placeholder="Diisi Pengelola BMN setelah diserahkan"
                />
                <p className="text-xs text-slate-400">
                  Diisi oleh Pengelola BMN setelah BA diserahkan — formulir ini
                  otomatis diperbarui. Anda cukup mengisi analisa dan foto bukti.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Tanggal (terisi otomatis)</Label>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-sm font-medium text-slate-800">
                    Pada hari ini, <strong>{tglTeks?.hari}</strong> Tanggal{" "}
                    <strong>{tglTeks?.tanggal}</strong> Bulan{" "}
                    <strong>{tglTeks?.bulan}</strong> Tahun{" "}
                    <strong>{tglTeks?.tahunKata}</strong>
                  </p>
                </div>
              </div>
            </div>

            {/* Nama aset (otomatis dari master aset) */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="namaAset">Nama Kendaraan / Alat</Label>
                <Input id="namaAset" value={namaAset} disabled />
                <p className="text-xs text-slate-400">
                  Terisi otomatis dari master aset yang diperiksa.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="kodeAset">Kode Aset</Label>
                <Input id="kodeAset" value={aset?.kode ?? "-"} disabled />
              </div>
            </div>

            {/* Tabel Informasi Kendala */}
            <div>
              <h3 className="mb-1 text-xs font-semibold text-slate-700">
                1. Informasi Kendala
              </h3>
              <p className="mb-2 text-xs text-slate-400">
                Diisi otomatis dari item checklist yang berstatus rusak.
              </p>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="w-10 px-3 py-2 text-left font-medium text-slate-600">
                        No
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-slate-600">
                        Nama Barang
                      </th>
                      <th className="w-32 px-3 py-2 text-left font-medium text-slate-600">
                        Merk/Type
                      </th>
                      <th className="w-28 px-3 py-2 text-left font-medium text-slate-600">
                        Jumlah
                      </th>
                      <th className="px-3 py-2 text-left font-medium text-slate-600">
                        Keterangan
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {kendala.map((k, idx) => (
                      <tr
                        key={idx}
                        className="border-b border-slate-100 last:border-0"
                      >
                        <td className="px-3 py-2 text-slate-500">{idx + 1}</td>
                        <td className="px-3 py-2 font-medium text-slate-800">
                          {k.label}
                          <span
                            className={cn(
                              "ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                              k.sifat === "Berat"
                                ? "bg-rose-100 text-rose-600"
                                : "bg-amber-100 text-amber-600"
                            )}
                          >
                            Rusak {k.sifat}
                          </span>
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            aria-label={`Merk ${k.label}`}
                            className="h-8 text-xs"
                            value={k.merk}
                            onChange={(e) =>
                              ubahBarisKendala(idx, { merk: e.target.value })
                            }
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            aria-label={`Jumlah ${k.label}`}
                            className="h-8 text-xs"
                            value={k.jumlah}
                            onChange={(e) =>
                              ubahBarisKendala(idx, { jumlah: e.target.value })
                            }
                          />
                        </td>
                        <td className="px-3 py-2">
                          <Input
                            aria-label={`Keterangan ${k.label}`}
                            className="h-8 text-xs"
                            value={k.keterangan}
                            onChange={(e) =>
                              ubahBarisKendala(idx, {
                                keterangan: e.target.value,
                              })
                            }
                          />
                        </td>
                      </tr>
                    ))}
                    {kendala.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-3 py-4 text-center text-sm text-slate-400">
                          Tidak ada item rusak.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Uraian / Analisa */}
            <div className="space-y-1.5">
              <Label htmlFor="uraian">2. Hasil Pemeriksaan / Analisa</Label>
              <Textarea
                id="uraian"
                rows={4}
                value={uraian}
                onChange={(e) => setUraian(e.target.value)}
                placeholder="Tulis hasil pemeriksaan / analisa kerusakan..."
              />
              <p className="text-xs text-slate-400">
                Setiap baris menjadi satu butir analisa (a, b, c, …) pada
                dokumen berita acara. Bila dikosongkan, butir analisa dibuat
                otomatis dari baris &quot;Informasi Kendala&quot;.
              </p>
            </div>

            {/* Upload Foto Bukti */}
            <div className="space-y-1.5">
              <Label>3. Foto Bukti ({fotoBukti.length} foto)</Label>
              <div
                className={cn(
                  "flex flex-wrap gap-3 rounded-lg border-2 border-dashed p-3",
                  fotoBukti.length > 0
                    ? "border-slate-300 bg-white"
                    : "border-slate-200 bg-slate-50"
                )}
              >
                {fotoBukti.length === 0 && (
                  <p className="text-sm text-slate-400">
                    Belum ada foto. Upload bukti kerusakan di sini.
                  </p>
                )}
                {fotoBukti.map((foto, idx) => {
                  const previewUrl = fotoBuktiUrls[idx] || "";
                  return (
                    <div
                      key={idx}
                      className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                    >
                      {previewUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={previewUrl}
                          alt={`Foto bukti pemeriksaan ${namaAset || "aset"} #${idx + 1}`}
                          title={`Foto bukti pemeriksaan ${namaAset || "aset"} #${idx + 1}`}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-slate-600">
                          Memuat…
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleHapusFoto(idx)}
                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-700"
                        aria-label="Hapus foto"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-28 w-28 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-100"
                >
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs">Tambah Foto</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  aria-label="Unggah foto bukti kerusakan"
                  onChange={handleFotoUpload}
                  className="hidden"
                />
              </div>
              <p className="text-xs text-slate-600">
                Bisa upload berapa pun foto sebagai bukti.
              </p>
            </div>

            {/* Penyerahan */}
            <div className="space-y-1.5">
              <Label>Penyerahan ke Tempat Service</Label>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-medium text-slate-800">
                  {KETERANGAN_SERVICE_DEFAULT}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Aset akan berstatus &quot;Maintenance&quot; setelah KAKANSAR
                  menyetujui berita acara ini. Selanjutnya Pengelola BMN membuat
                  tiket maintenance.
                </p>
              </div>
            </div>

            {pesan && (
              <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-2.5">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <p className="text-xs text-emerald-800">{pesan}</p>
              </div>
            )}

            {gagal && (
              <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                <p className="text-xs text-rose-800">{gagal}</p>
              </div>
            )}

            {/* Aksi */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-3">
              <Button variant="outline" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Cetak
              </Button>
              <Button variant="secondary" onClick={handleSimpanDraf}>
                <Save className="h-4 w-4" />
                Simpan Draf
              </Button>
              <Button
                onClick={handleSerahkan}
                disabled={!aset || menyerahkan}
              >
                <Send className="h-4 w-4" />
                {menyerahkan ? "Menyerahkan…" : "Serahkan ke BMN"}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Aksi cetak pratinjau (tidak ikut dicetak) ─────────────────────── */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Pratinjau dokumen berita acara — 3 halaman A4, dicetak sesuai
          template BASARNAS.
        </p>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Cetak / Simpan PDF
        </Button>
      </div>

      {/* ── Pratinjau dokumen (identik dengan template berita acara) ───────── */}
      <DokumenBeritaAcara
        namaAset={namaAset}
        nomor={nomor}
        tanggal={tanggalDokumen}
        kendala={kendala}
        butirAnalisa={butirAnalisa}
        fotoBukti={fotoBukti}
        pengajuNama={pjUser?.nama ?? ses.nama}
        pengajuJabatan={
          pjUser
            ? roleLabels[(pjUser.role as never) ?? "OPERATOR_LAPANGAN"]
            : ses.jabatan
        }
        pelaporNama={pelaporNama}
        pelaporJabatan={pelaporJabatan}
      />
    </div>
  );
}
