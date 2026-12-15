"use client";

import Link from "next/link";
import {
  ShieldCheck,
  Database,
  HardDrive,
  RefreshCw,
  Clock,
  CheckCircle2,
  Users,
  ScrollText,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  useAsets,
  useSupabaseUsers,
  useActivityLog,
} from "@/components/shared/use-supabase-data";
import { STORAGE_BUCKET } from "@/lib/storage-upload";
import { cn } from "@/lib/utils";

interface StatusSistemItem {
  id: string;
  kategori: "Keamanan" | "Penyimpanan" | "Sinkronisasi";
  nama: string;
  deskripsi: string;
  nilai: string;
  icon: React.ElementType;
}

const KONFIGURASI_AKTIF: StatusSistemItem[] = [
  {
    id: "auth-nip",
    kategori: "Keamanan",
    nama: "Autentikasi NIP & Sesi SSR",
    deskripsi:
      "Login memakai NIP (16–18 digit) melalui Supabase Auth dan cookie SSR yang disinkronkan oleh Next.js Proxy.",
    nilai: "Aktif",
    icon: ShieldCheck,
  },
  {
    id: "rls-nip",
    kategori: "Keamanan",
    nama: "Row-Level Security (RLS) Berbasis Role & NIP",
    deskripsi:
      "Isolasi akses antar-role (ADMIN_IT, PENGELOLA_BMN, KAKANSAR, OPERATOR_LAPANGAN, AKUNTOR) diterapkan langsung di PostgreSQL.",
    nilai: "Aktif",
    icon: ShieldCheck,
  },
  {
    id: "password-policy",
    kategori: "Keamanan",
    nama: "Kebijakan Password Pengguna",
    deskripsi:
      "Validasi minimal 8 karakter pada API pembuatan akun, reset password Admin IT, dan ubah password mandiri.",
    nilai: "Min. 8 Karakter",
    icon: ShieldCheck,
  },
  {
    id: "private-storage",
    kategori: "Penyimpanan",
    nama: `Bucket Media Privat (${STORAGE_BUCKET})`,
    deskripsi:
      "Foto bukti baru dikompresi di klien lalu diunggah ke bucket privat Supabase Storage dengan akses Signed URL (fallback Base64 lama tetap didukung).",
    nilai: "Private Bucket",
    icon: HardDrive,
  },
  {
    id: "smart-cache",
    kategori: "Sinkronisasi",
    nama: "Smart In-Memory Cache & Supabase Realtime",
    deskripsi:
      "Data disimpan in-memory (tanpa IndexedDB lokal) dengan sinkronisasi Realtime postgres_changes dan revalidasi otomatis bila tab tidur > 2 menit.",
    nilai: "In-Memory + Realtime",
    icon: RefreshCw,
  },
  {
    id: "timezone",
    kategori: "Sinkronisasi",
    nama: "Zona Waktu Operasional Kantor",
    deskripsi:
      "Seluruh format tanggal operasional Kantor SAR Kelas B Mamuju mengikuti Waktu Indonesia Tengah.",
    nilai: "WITA (UTC+8)",
    icon: Clock,
  },
];

function SummaryCard({
  label,
  value,
  subText,
  icon: Icon,
  iconBg,
  iconColor,
}: {
  label: string;
  value: string | number;
  subText: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg",
            iconBg
          )}
        >
          <Icon className={cn("h-6 w-6", iconColor)} />
        </div>
        <div className="min-w-0">
          <p className="text-lg font-bold text-slate-800">{value}</p>
          <p className="text-sm text-slate-600">{label}</p>
          <p className="truncate text-xs text-slate-600">{subText}</p>
        </div>
      </div>
    </Card>
  );
}

export default function PengaturanPage() {
  const { data: users, loading: loadingUsers } = useSupabaseUsers();
  const { data: asets, loading: loadingAsets } = useAsets();
  const { data: logs, loading: loadingLogs } = useActivityLog(500);

  const activeUsers = users.filter((u) => u.aktif).length;
  const supabaseConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-800">
            Status &amp; Konfigurasi Sistem
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Ringkasan kebijakan keamanan, penyimpanan media, dan koneksi
            layanan aktif Dashboard SIAP SAR
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/pengguna">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Users className="h-4 w-4" />
              Kelola Pengguna
            </Button>
          </Link>
          <Link href="/admin/log-aktivitas">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ScrollText className="h-4 w-4" />
              Log Aktivitas
            </Button>
          </Link>
        </div>
      </div>

      {/* Ringkasan Kondisi Nyata */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Koneksi Database"
          value={supabaseConfigured ? "Terhubung" : "Belum Dikonfigurasi"}
          subText="Supabase PostgreSQL + RLS"
          icon={Database}
          iconBg={supabaseConfigured ? "bg-emerald-50" : "bg-rose-50"}
          iconColor={supabaseConfigured ? "text-emerald-600" : "text-rose-600"}
        />
        <SummaryCard
          label="Pengguna Aktif"
          value={loadingUsers ? "…" : activeUsers}
          subText={loadingUsers ? "Memuat…" : `Dari ${users.length} akun terdaftar`}
          icon={Users}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <SummaryCard
          label="Aset BMN Terdata"
          value={loadingAsets ? "…" : asets.length}
          subText="Master aset aktif di database"
          icon={CheckCircle2}
          iconBg="bg-primary-light"
          iconColor="text-primary"
        />
        <SummaryCard
          label="Log Audit Terbaru"
          value={loadingLogs ? "…" : logs.length}
          subText="Batas muat awal 500 entri"
          icon={ScrollText}
          iconBg="bg-slate-100"
          iconColor="text-slate-700"
        />
      </div>

      {/* Kebijakan & Parameter Sistem Aktif */}
      <Card className="divide-y divide-slate-200 p-0">
        {KONFIGURASI_AKTIF.map((item) => (
          <div
            key={item.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                <item.icon className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-slate-800">
                    {item.nama}
                  </h2>
                  <Badge variant="outline" className="text-xs">
                    {item.kategori}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">{item.deskripsi}</p>
              </div>
            </div>
            <Badge variant="success" className="w-fit shrink-0">
              {item.nilai}
            </Badge>
          </div>
        ))}
      </Card>
    </div>
  );
}
