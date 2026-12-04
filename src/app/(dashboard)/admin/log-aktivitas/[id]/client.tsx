"use client";

import Link from "next/link";
import {
  ArrowLeft,
  ScrollText,
  User,
  IdCard,
  Shield,
  Building2,
  Hash,
  Clock,
  Globe,
  MonitorSmartphone,
  FileText,
  GitCompareArrows,
  CheckCircle2,
  XCircle,
  Cpu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  kategoriLog,
  labelKategori,
  labelAksi,
  statusLog,
  statusBadgeVariant,
  metadataLog,
  payloadDetail,
} from "@/components/shared/log-aktivitas";
import { formatTanggalWaktu } from "@/components/shared/mock-data";
import { roleLabels, roleDescriptions } from "@/config/navigation";
import type { LogAktivitasMapped } from "@/components/shared/supabase-mock-mapper";
import type { UserInfo } from "@/components/shared/use-supabase-data";
import { cn } from "@/lib/utils";

/** Nama unit kerja berdasarkan role (Kantor SAR Mamuju / Pos SAR Majene). */
function unitKerja(role?: string): string {
  if (!role) return "Kantor SAR Mamuju";
  const map: Record<string, string> = {
    ADMIN_IT: "Kantor SAR Mamuju — Bagian IT",
    PENGELOLA_BMN: "Kantor SAR Mamuju — Pengelola BMN",
    KAKANSAR: "Kantor SAR Mamuju — Kepala Kantor",
    OPERATOR_LAPANGAN: "Pos SAR Majene — Operator Lapangan",
    AKUNTOR: "Kantor SAR Mamuju — Bagian Akuntansi",
  };
  return map[role] ?? "Kantor SAR Mamuju";
}

/**
 * Baris detail kartu — label kecil + nilai, dengan ikon kotak 10×10.
 * Dideklarasikan di scope modul agar tidak dibuat ulang tiap render.
 */
function DetailRow({
  icon: Icon,
  label,
  children,
  mono,
}: {
  icon: React.ElementType;
  label: string;
  children: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
        <Icon className="h-5 w-5 text-slate-500" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-wider text-slate-500">{label}</p>
        <div className={cn("text-sm font-medium text-slate-800", mono && "font-mono")}>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LogDetailClient({
  log,
  user,
}: {
  log: LogAktivitasMapped;
  user: UserInfo | null;
}) {
  const kategori = kategoriLog(log);
  const status = statusLog(log.detail);
  const meta = metadataLog(log);
  const { json } = payloadDetail(log.detail);

  // Parse "Aksi X pada Target" → payload perubahan (field lama vs baru).
  const breakdown: { label: string; nilai: string }[] | null = json
    ? Array.isArray(json)
      ? (json as Record<string, unknown>[]).map((o) => ({
          label: String(o.label ?? o.field ?? "Item"),
          nilai: String(o.keterangan ?? o.nilai ?? JSON.stringify(o)),
        }))
      : Object.entries(json as Record<string, unknown>).map(([k, v]) => ({
          label: k,
          nilai: typeof v === "object" ? JSON.stringify(v) : String(v),
        }))
    : null;

  // Timestamp lengkap (tanggal + jam:menit:detik).
  const tsBaru = new Date(log.tanggal);
  const timestampLengkap = tsBaru.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZone: "Asia/Makassar",
  });

  const roleLabel = user ? roleLabels[user.role as keyof typeof roleLabels] : undefined;
  const statusVariant = statusBadgeVariant(status);

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/log-aktivitas"
            aria-label="Kembali ke daftar log"
            className="inline-flex size-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-800">
              Detail Log Aktivitas
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {log.aksi} pada {log.target} — {formatTanggalWaktu(log.tanggal)}
            </p>
          </div>
        </div>
        <Badge variant={statusVariant} className="px-3 py-1">
          {status === "Berhasil" ? "Berhasil" : "Gagal"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Kiri: ID & timestamp + metadata teknis */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Hash className="h-5 w-5 text-primary" />
                <CardTitle>ID Log & Waktu</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <DetailRow icon={Hash} label="ID Log" mono>
                {log.id}
              </DetailRow>
              <DetailRow icon={Clock} label="Timestamp Lengkap">
                {timestampLengkap} <span className="text-xs text-slate-400">(WITA)</span>
              </DetailRow>
              <DetailRow icon={Clock} label="Tanggal & Waktu">
                {formatTanggalWaktu(log.tanggal)}
              </DetailRow>
              <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                  {status === "Berhasil" ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                  ) : (
                    <XCircle className="h-5 w-5 text-rose-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs uppercase tracking-wider text-slate-500">
                    Status Aktivitas
                  </p>
                  <Badge variant={statusVariant}>{status}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Cpu className="h-5 w-5 text-primary" />
                <CardTitle>Informasi Teknis / Metadata</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <DetailRow icon={Globe} label="Endpoint / URL">
                <span className="font-mono">{meta.endpoint}</span>
              </DetailRow>
              <DetailRow icon={MonitorSmartphone} label="Modul">
                {meta.modul}
              </DetailRow>
              <DetailRow icon={FileText} label="Kategori Modul">
                {labelKategori(kategori)}
              </DetailRow>
            </CardContent>
          </Card>
        </div>

        {/* Kanan: aktor + perubahan data */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <User className="h-5 w-5 text-primary" />
                <CardTitle>Aktor / Pengguna</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {user ? (
                <>
                  <DetailRow icon={User} label="Nama Lengkap">
                    {user.nama}
                  </DetailRow>
                  <DetailRow icon={IdCard} label="NIP / Username" mono>
                    {user.nip || "-"}
                  </DetailRow>
                  <div className="flex items-start gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                      <Shield className="h-5 w-5 text-slate-500" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs uppercase tracking-wider text-slate-500">
                        Role
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="primary" className="text-xs">
                          {roleLabel}
                        </Badge>
                        <span className="text-xs text-slate-400">
                          {user.aktif ? "Akun aktif" : "Akun nonaktif"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <DetailRow icon={Building2} label="Unit Kerja">
                    {unitKerja(user.role)}
                  </DetailRow>
                  <DetailRow icon={IdCard} label="Deskripsi Role">
                    <span className="text-xs font-normal text-slate-500">
                      {roleDescriptions[user.role as keyof typeof roleDescriptions]}
                    </span>
                  </DetailRow>
                </>
              ) : (
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                    <Cpu className="h-5 w-5 text-slate-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-wider text-slate-500">
                      Aktor
                    </p>
                    <p className="text-sm font-medium text-slate-800">
                      {log.userId ? `Sistem (NIP ${log.userId})` : "Sistem"}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      Tidak ditemukan akun pengguna terkait log ini.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Perubahan Data */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <GitCompareArrows className="h-5 w-5 text-primary" />
                <CardTitle>Perubahan Data / Detail Aktivitas</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {/* Deskripsi ringkas */}
              <p className="text-sm text-slate-700">{log.detail}</p>

              {/* Payload JSON rapi bila tersedia */}
              {breakdown && breakdown.length > 0 ? (
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Perubahan field
                  </p>
                  <div className="space-y-2">
                    {breakdown.map((b, i) => (
                      <div
                        key={i}
                        className="rounded-lg border border-slate-100 bg-slate-50 p-3"
                      >
                        <p className="text-xs font-medium text-slate-500">
                          {b.label}
                        </p>
                        <p className="mt-0.5 text-sm text-slate-800">
                          {b.nilai}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Payload JSON mentah bila ada */}
              {json && (
                <div className="mt-4">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Payload JSON
                  </p>
                  <pre className="overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    {JSON.stringify(json, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Tumpukan aksi bawah */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/admin/log-aktivitas">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Log Aktivitas
          </Button>
        </Link>
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
          <ScrollText className="h-3.5 w-3.5" />
          Jenis aksi: <span className="font-medium text-slate-500">{labelAksi(log.aksi)}</span>
        </p>
      </div>
    </div>
  );
}
