"use client";

import Link from "next/link";
import { FileText, FilePlus2, CheckCircle2, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  beritaAcaraByChecklist,
  useBeritaAcara,
} from "@/components/shared/berita-acara-store";

/**
 * Tombol & status "Berita Acara" pada panel Aksi Pemeriksaan detail checklist.
 *
 * - Memantau cache `useBeritaAcara()` secara reaktif agar status BA selalu
 *   ter-update saat membuka/menyegarkan halaman detail checklist.
 * - Tidak pernah merender kosong saat `adaRusak = true`: menampilkan aksi
 *   sesuai status checklist & status BA (`Buat Berita Acara`, `Lanjutkan Draft`,
 *   `Lihat Berita Acara`, peringatan checklist belum lengkap, atau keterangan
 *   menunggu PJ kendaraan untuk user non-PJ).
 */
export default function TombolBeritaAcara({
  checklistId,
  adaRusak,
  /** true jika masih ada item "Belum Diperiksa" → BA tidak valid. */
  draftBelumLengkap,
  /** Role & kepemilikan PJ ini diizinkan membuat/mengisi BA. */
  boleh = true,
}: {
  checklistId: string;
  adaRusak: boolean;
  draftBelumLengkap?: boolean;
  boleh?: boolean;
}) {
  const beritaAcaraList = useBeritaAcara();

  if (!adaRusak) return null;

  const ba =
    beritaAcaraList.find((b) => b.checklistId === checklistId) ??
    beritaAcaraByChecklist(checklistId);
  const masihDraft = ba?.status === "Draf";
  const ditolak = ba?.status === "Ditolak";
  const sudahDiserahkan = Boolean(ba && !masihDraft);

  // Jika checklist belum lengkap dan belum ada BA (atau BA masih Draf),
  // tampilkan peringatan agar checklist dilengkapi terlebih dahulu.
  if (draftBelumLengkap && (!ba || masihDraft)) {
    return (
      <div className="mt-auto space-y-2">
        {ba && (
          <Badge variant="default" className="px-2.5 py-0.5 text-xs">
            <CheckCircle2 className="mr-1 h-3 w-3" />
            Berita Acara: {ba.status}
          </Badge>
        )}
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Checklist belum lengkap — lengkapi dulu sebelum pengisian Berita
            Acara.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-auto flex flex-col gap-2">
      {ba ? (
        <Badge
          variant={
            ba.status === "Disetujui"
              ? "success"
              : ba.status === "Ditolak"
                ? "danger"
                : ba.status === "Draf"
                  ? "default"
                  : "warning"
          }
          className="w-fit px-2.5 py-0.5 text-xs"
        >
          <CheckCircle2 className="mr-1 h-3 w-3" />
          Berita Acara: {ba.status}
        </Badge>
      ) : (
        <p className="text-xs text-slate-500">
          {boleh
            ? "Belum ada Berita Acara — item rusak perlu dilaporkan."
            : "Belum ada Berita Acara — menunggu penanggung jawab kendaraan."}
        </p>
      )}

      {boleh ? (
        <Link href={`/operator/checklist/${checklistId}/berita-acara`} className="w-fit">
          <Button
            variant={sudahDiserahkan && !ditolak ? "outline" : "primary"}
            size="sm"
          >
            {ba ? (
              <FileText className="h-3.5 w-3.5" />
            ) : (
              <FilePlus2 className="h-3.5 w-3.5" />
            )}
            {!ba
              ? "Buat Berita Acara"
              : masihDraft
                ? "Lanjutkan Draft"
                : ditolak
                  ? "Perbaiki & Ajukan Ulang"
                  : "Lihat Berita Acara"}
          </Button>
        </Link>
      ) : (
        masihDraft && (
          <p className="text-xs text-slate-500">
            Menunggu penanggung jawab kendaraan melanjutkan draft.
          </p>
        )
      )}
    </div>
  );
}
