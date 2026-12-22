"use client";

import Link from "next/link";
import {
  Users,
  Shield,
  Settings,
  Activity,
  Compass,
  LogIn,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatTanggal } from "@/lib/domain-helpers";
import { useSupabaseUsers, useActivityLog } from "@/components/shared/use-supabase-data";
import {
  kategoriLog,
  kategoriWarnaDot,
  labelKategori,
} from "@/components/shared/log-aktivitas";
import { DataError } from "@/components/shared/data-state";
import { AdminPageSkeleton } from "@/components/shared/skeletons/admin";
import { cn } from "@/lib/utils";

// ─── Data untuk halaman setting ──────────────────────────────────────────────
const pengaturanSistem = [
  {
    id: "set-01",
    kategori: "Keamanan",
    nama: "Waktu Sesi Login",
    nilai: "30 menit",
    status: "Aktif",
  },
  {
    id: "set-02",
    kategori: "Keamanan",
    nama: "Password Policy",
    namaDetail: "Min. 8 karakter, huruf besar & angka",
    nilai: "8+ karakter",
    status: "Aktif",
  },
  {
    id: "set-03",
    kategori: "Notifikasi",
    nama: "Email Notifikasi",
    nilai: "Aktif",
    status: "Aktif",
  },
  {
    id: "set-04",
    kategori: "Notifikasi",
    nama: "Push Notification",
    nilai: "Aktif",
    status: "Aktif",
  },
  {
    id: "set-05",
    kategori: "Sistem",
    nama: "Backup Otomatis",
    nilai: "Harian (02:00 WITA)",
    status: "Aktif",
  },
  {
    id: "set-06",
    kategori: "Sistem",
    nama: "Log Audit",
    nilai: "180 hari",
    status: "Aktif",
  },
];

// ─── Komponen ────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, iconBg, iconColor, subText }: {
  label: string;
  value: string | number;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  subText?: string;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-4">
        <div className={cn("w-12 h-12 rounded-lg flex items-center justify-center", iconBg)}>
          <Icon className={cn("h-6 w-6", iconColor)} />
        </div>
        <div>
          <p className="text-lg font-bold text-slate-800">{value}</p>
          <p className="text-sm text-slate-500">{label}</p>
          {subText && <p className="text-xs text-slate-400">{subText}</p>}
        </div>
      </div>
    </Card>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export default function AdminPage() {
  // Pengguna & Log dari Supabase; pengaturan sistem tetap konfigurasi lokal.
  const { data: users, loading, error, refetch } = useSupabaseUsers();
  const { data: logs, loading: loadingLogs } = useActivityLog();
  
  const activeUsers = users.filter((u) => u.aktif).length;
  const totalUsers = users.length;
  
  /**
   * Helper untuk mengambil nama user dari ID/NIP berdasarkan user_id di log
   */
  const findUsername = (nip?: string) => {
    if (!nip) return "Sistem";
    // Cari di list users berdasarkan nip
    const found = users.find((u) => u.nip === nip);
    return found?.nama || nip;
  }

  if (loading) {
    return <AdminPageSkeleton />;
  }
  if (error) {
    return (
      <DataError
        error={error}
        onRetry={refetch}
        label="Gagal memuat data pengguna dari database"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Dashboard Admin</h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitoring sistem, konfigurasi, dan aktivitas pengguna
          </p>
        </div>
        <Link href="/admin/pengguna">
          <Button>
            <Users className="h-4 w-4" />
            Kelola Pengguna
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Pengguna"
          value={totalUsers}
          icon={Users}
          iconBg="bg-primary-light dark:bg-orange-500/15"
          iconColor="text-primary dark:text-orange-400"
          subText={`${activeUsers} aktif`}
        />
        <StatCard
          label="Admin IT"
          value={users.filter((u) => u.role === "ADMIN_IT").length}
          icon={Shield}
          iconBg="bg-blue-50 dark:bg-blue-500/15"
          iconColor="text-blue-700 dark:text-blue-400"
        />
        <StatCard
          label="Operator Lapangan"
          value={users.filter((u) => u.role === "OPERATOR_LAPANGAN").length}
          icon={Compass}
          iconBg="bg-emerald-50 dark:bg-emerald-500/15"
          iconColor="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Login Hari Ini"
          value={12}
          icon={LogIn}
          iconBg="bg-amber-50 dark:bg-amber-500/15"
          iconColor="text-amber-700 dark:text-amber-400"
          subText="Terakhir: 17:45 WITA"
        />
      </div>


      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pengaturan Sistem */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" />
                Pengaturan Sistem
              </CardTitle>
              <Link href="/admin/pengaturan">
                <Button variant="ghost" size="sm">
                  Semua Pengaturan
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {pengaturanSistem.slice(0, 4).map((setting) => (
                <div key={setting.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{setting.nama}</p>
                    <p className="text-xs text-slate-500">{setting.kategori} • {setting.nilai}</p>
                  </div>
                  <Badge variant={setting.status === "Aktif" ? "success" : "warning"}>
                    {setting.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Log Sistem */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-primary" />
                Log Aktivitas Terbaru
              </CardTitle>
              <Link href="/admin/log-aktivitas">
                <Button variant="ghost" size="sm">
                  Lihat Semua Log
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {loadingLogs ? (
                <p className="text-sm text-slate-600 italic">Memuat log aktivitas...</p>
              ) : (
                logs && logs.length > 0 ? (
                  <div className="space-y-3">
                    {logs.slice(0, 6).map((log) => {
                      const kategori = kategoriLog(log);
                      const dotColor =
                        kategoriWarnaDot[
                          kategori as Exclude<keyof typeof kategoriWarnaDot, "Semua">
                        ] ?? "bg-slate-400";
                      return (
                        <Link
                          key={log.id}
                          href={`/admin/log-aktivitas/${log.id}`}
                          className="group flex items-start gap-3 rounded-lg border border-transparent bg-slate-50 p-3 transition-colors hover:border-primary/30 hover:bg-slate-100"
                        >
                          <div className={cn("mt-2 h-2 w-2 shrink-0 rounded-full", dotColor)} />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-700 group-hover:text-slate-900">
                              {log.aksi} pada {log.target}
                            </p>
                            <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                              {log.detail}
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <p className="text-xs text-slate-600">
                                {formatTanggal(log.tanggal)} • {findUsername(log.userId)}
                              </p>
                              <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                                {labelKategori(kategori)}
                                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-slate-600 italic">
                    Belum ada aktivitas tercatat.
                  </p>
                )
              )}
            </div>
          </CardContent>
        </Card>
      </div>

    </div>
  );
}