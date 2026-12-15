"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  IdCard,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Package,
  Save,
  Shield,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import {
  filterNavGroupsForNip,
  getDefaultPageForRole,
  navGroupsByRole,
  roleDescriptions,
  roleLabels,
} from "@/config/navigation";
import { formatTanggal, type UserRole } from "@/lib/domain-helpers";
import { invalidateTables } from "@/lib/query-client";
import { notifyLocalStorageChange } from "@/lib/use-local-storage";
import { useActivityLog, useAsets } from "@/components/shared/use-supabase-data";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/supabase";

interface ProfileClientProps {
  initialProfile: UserProfile | null;
}

function getInitials(nama: string): string {
  const clean = nama.trim();
  if (!clean) return "US";
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function StatCard({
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
          <p className="truncate text-base font-bold text-slate-800">{value}</p>
          <p className="text-sm text-slate-600">{label}</p>
          <p className="truncate text-xs text-slate-600">{subText}</p>
        </div>
      </div>
    </Card>
  );
}

export function ProfileClient({ initialProfile }: ProfileClientProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(initialProfile);

  const [formData, setFormData] = useState({
    nama: initialProfile?.nama ?? "",
    nip: initialProfile?.nip ?? "",
    email: initialProfile?.email ?? "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);

  const { data: asets } = useAsets();
  const { data: activityLogs } = useActivityLog(100);

  const asetTanggungJawab = useMemo(() => {
    if (!profile?.nip) return [];
    return asets.filter((a) => a.penanggungJawab === profile.nip);
  }, [asets, profile]);

  const aktivitasSaya = useMemo(() => {
    if (!profile?.nip) return [];
    return activityLogs
      .filter((log) => log.userId === profile.nip)
      .slice(0, 5);
  }, [activityLogs, profile]);

  const aksesModul = useMemo(() => {
    if (!profile) return [];
    const role = profile.role as UserRole;
    return filterNavGroupsForNip(navGroupsByRole[role] ?? [], profile.nip, role);
  }, [profile]);

  const totalMenuAkses = useMemo(
    () => aksesModul.reduce((acc, g) => acc + g.items.length, 0),
    [aksesModul]
  );

  const handleProfileChange = (field: "nama" | "nip" | "email", value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
    if (success) setSuccess(null);
  };

  const handlePasswordChange = (
    field: "currentPassword" | "newPassword" | "confirmPassword",
    value: string
  ) => {
    setPasswordData((prev) => ({ ...prev, [field]: value }));
    if (passwordError) setPasswordError(null);
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!formData.nama.trim()) {
      setError("Nama lengkap wajib diisi");
      return;
    }

    setSavingProfile(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Gagal memperbarui profil");
      }

      setProfile(json.data);
      setFormData({
        nama: json.data.nama ?? "",
        nip: json.data.nip ?? "",
        email: json.data.email ?? "",
      });
      setSuccess("Profil berhasil diperbarui!");

      // Update localStorage + sinkronkan cache React Query user + trigger re-render header/sidebar
      localStorage.setItem("userNama", json.data.nama);
      notifyLocalStorageChange();
      await invalidateTables(["users"]);
      router.refresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan";
      setError(message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (!passwordData.currentPassword) {
      setPasswordError("Password saat ini wajib diisi");
      return;
    }
    if (passwordData.newPassword.length < 8) {
      setPasswordError("Password baru minimal 8 karakter");
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError("Konfirmasi password tidak cocok");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Gagal mengubah password");
      }

      setProfile((prev) =>
        prev ? { ...prev, password_changed: true } : prev
      );
      setPasswordSuccess(true);
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setTimeout(() => {
        setShowPasswordForm(false);
        setPasswordSuccess(false);
      }, 2000);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Terjadi kesalahan";
      setPasswordError(message);
    } finally {
      setSavingPassword(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
        <User className="h-12 w-12 text-slate-300" />
        <div>
          <h1 className="text-lg font-bold text-slate-800">
            Profil tidak ditemukan
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Data akun belum tersedia atau sesi Anda perlu dimuat ulang.
          </p>
        </div>
        <Button onClick={() => router.back()} variant="outline">
          Kembali
        </Button>
      </div>
    );
  }

  const userRole = profile.role as UserRole;
  const roleLabel = roleLabels[userRole] ?? profile.role;
  const roleDesc = roleDescriptions[userRole] ?? "Pengguna sistem SIAP SAR";
  const dashboardHref = getDefaultPageForRole(userRole);

  return (
    <div className="space-y-6">
      {/* Page Header — konsisten dengan detail pengguna & halaman dashboard lain */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href={dashboardHref}
            aria-label="Kembali ke dashboard"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-light">
            <span className="text-sm font-bold text-primary">
              {getInitials(profile.nama)}
            </span>
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-slate-800">
              {profile.nama}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              {roleLabel} · {roleDesc}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={profile.aktif ? "success" : "danger"} className="px-3 py-1">
            {profile.aktif ? "Akun Aktif" : "Akun Nonaktif"}
          </Badge>
          <Badge variant="outline" className="px-3 py-1">
            {roleLabel}
          </Badge>
        </div>
      </div>

      {/* Stat Cards Ringkasan Akun */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Role Akses"
          value={roleLabel}
          subText="Hak akses sesuai SK/Admin IT"
          icon={ShieldCheck}
          iconBg="bg-primary-light"
          iconColor="text-primary"
        />
        <StatCard
          label="Status Keamanan"
          value={profile.password_changed ? "Sudah Diubah" : "Password Default"}
          subText={
            profile.password_changed
              ? "Password pribadi aktif"
              : "Disarankan segera ganti password"
          }
          icon={KeyRound}
          iconBg={profile.password_changed ? "bg-emerald-50" : "bg-amber-50"}
          iconColor={profile.password_changed ? "text-emerald-600" : "text-amber-600"}
        />
        <StatCard
          label="Modul Tersedia"
          value={`${totalMenuAkses} Menu`}
          subText={`Dalam ${aksesModul.length} kategori navigasi`}
          icon={Shield}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <StatCard
          label="Aset Tanggung Jawab"
          value={asetTanggungJawab.length}
          subText={
            asetTanggungJawab.length > 0
              ? "Kendaraan / peralatan terhubung ke NIP"
              : "Tidak ada aset yang ditugaskan"
          }
          icon={Package}
          iconBg="bg-slate-100"
          iconColor="text-slate-700"
        />
      </div>

      {/* Informasi Akun */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-primary" />
            <CardTitle>Informasi Akun</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-light">
                <IdCard className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  NIP (Identitas Login)
                </p>
                <p className="mt-0.5 font-mono text-sm font-medium text-slate-800">
                  {profile.nip || "-"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-light">
                <Mail className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Email / Kontak
                </p>
                <p className="mt-0.5 break-all text-sm font-medium text-slate-800">
                  {profile.email || "-"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-light">
                <ShieldCheck className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Status &amp; Role
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-800">
                  {roleLabel} ({profile.aktif ? "Aktif" : "Nonaktif"})
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                <Calendar className="h-5 w-5 text-slate-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Terdaftar Sejak
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-800">
                  {profile.created_at ? formatTanggal(profile.created_at) : "-"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                <Calendar className="h-5 w-5 text-slate-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  Terakhir Diperbarui
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-800">
                  {profile.updated_at ? formatTanggal(profile.updated_at) : "-"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                <User className="h-5 w-5 text-slate-600" />
              </div>
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider text-slate-500">
                  ID Akun
                </p>
                <p className="mt-0.5 truncate font-mono text-xs font-medium text-slate-700">
                  {profile.id}
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Informasi & Keamanan Akun */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Form Edit Profil */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Save className="h-5 w-5 text-primary" />
              <CardTitle>Edit Informasi Profil</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            {success && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{success}</span>
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="profile-nama">Nama Lengkap</Label>
                <Input
                  id="profile-nama"
                  value={formData.nama}
                  onChange={(e) => handleProfileChange("nama", e.target.value)}
                  required
                  disabled={savingProfile}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-nip">
                  NIP (Identitas Login — hanya dapat diubah Admin IT)
                </Label>
                <Input
                  id="profile-nip"
                  value={formData.nip}
                  onChange={(e) => handleProfileChange("nip", e.target.value)}
                  disabled
                  className="cursor-not-allowed bg-slate-50 font-mono text-slate-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="profile-email">Email Kontak (Opsional)</Label>
                <Input
                  id="profile-email"
                  type="email"
                  aria-describedby="profile-email-help"
                  value={formData.email}
                  onChange={(e) => handleProfileChange("email", e.target.value)}
                  disabled={savingProfile}
                />
                <p id="profile-email-help" className="text-xs text-slate-600">
                  Digunakan untuk kontak/notifikasi, bukan untuk login.
                </p>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={savingProfile} className="gap-2">
                  {savingProfile ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Simpan Perubahan
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Keamanan Akun & Ganti Password */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <KeyRound className="h-5 w-5 text-primary" />
                <CardTitle>Keamanan Akun</CardTitle>
              </div>
              <Badge
                variant={profile.password_changed ? "success" : "warning"}
              >
                {profile.password_changed ? "Sudah Diubah" : "Default"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {!showPasswordForm ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm font-medium text-slate-800">
                    Password Login
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {profile.password_changed
                      ? "Anda sudah mengganti password bawaan. Pastikan tetap menggunakan password minimal 8 karakter yang sulit ditebak."
                      : "Akun masih memakai password awal. Segera ubah password Anda untuk menjaga keamanan akses operasional."}
                  </p>
                </div>
                <div className="flex justify-end">
                  <Button
                    variant="outline"
                    onClick={() => setShowPasswordForm(true)}
                    className="gap-2"
                  >
                    <Lock className="h-4 w-4" />
                    Ganti Password
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                {passwordError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600"
                  >
                    {passwordError}
                  </div>
                )}
                {passwordSuccess && (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Password berhasil diubah!</span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="current-password">Password Saat Ini</Label>
                  <div className="relative">
                    <Input
                      id="current-password"
                      type={showCurrentPw ? "text" : "password"}
                      placeholder="Masukkan password saat ini"
                      value={passwordData.currentPassword}
                      onChange={(e) =>
                        handlePasswordChange("currentPassword", e.target.value)
                      }
                      required
                      disabled={savingPassword}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      aria-label="Tampilkan password saat ini"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showCurrentPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-password">Password Baru</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showNewPw ? "text" : "password"}
                      placeholder="Minimal 8 karakter"
                      value={passwordData.newPassword}
                      onChange={(e) =>
                        handlePasswordChange("newPassword", e.target.value)
                      }
                      minLength={8}
                      required
                      disabled={savingPassword}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw((v) => !v)}
                      aria-label="Tampilkan password baru"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showNewPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Konfirmasi Password</Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPw ? "text" : "password"}
                      placeholder="Ulangi password baru"
                      value={passwordData.confirmPassword}
                      onChange={(e) =>
                        handlePasswordChange("confirmPassword", e.target.value)
                      }
                      minLength={8}
                      required
                      disabled={savingPassword}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPw((v) => !v)}
                      aria-label="Tampilkan konfirmasi password"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setShowPasswordForm(false);
                      setPasswordError(null);
                      setPasswordData({
                        currentPassword: "",
                        newPassword: "",
                        confirmPassword: "",
                      });
                    }}
                    disabled={savingPassword}
                  >
                    Batal
                  </Button>
                  <Button type="submit" disabled={savingPassword}>
                    {savingPassword ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Mengubah...
                      </>
                    ) : (
                      "Ubah Password"
                    )}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Hak Akses Modul & Aset Tanggung Jawab */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <CardTitle>Hak Akses Modul</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-500">{roleDesc}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {aksesModul.map((group) => (
              <div
                key={group.title}
                className="rounded-lg border border-slate-200 p-4"
              >
                <p className="mb-2 text-sm font-semibold text-slate-800">
                  {group.title}
                </p>
                <ul className="space-y-1.5">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="flex items-center gap-2 text-xs text-slate-600 transition-colors hover:text-primary"
                      >
                        <span className="size-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {asetTanggungJawab.length > 0 && (
            <div className="border-t border-slate-200 pt-4">
              <p className="mb-2.5 text-sm font-semibold text-slate-800">
                Aset dalam Tanggung Jawab ({asetTanggungJawab.length})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {asetTanggungJawab.map((aset) => (
                  <div
                    key={aset.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {aset.namaReferensi || aset.nama}
                      </p>
                      <p className="truncate font-mono text-xs text-slate-500">
                        {aset.kode}
                      </p>
                    </div>
                    <Badge variant="outline" className="shrink-0 text-xs">
                      {aset.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Aktivitas Terbaru Saya */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <CardTitle>Aktivitas Terbaru Saya</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          {aktivitasSaya.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <Shield className="h-8 w-8 text-slate-300" />
              <p className="text-sm text-slate-500">
                Belum ada riwayat aktivitas tercatat untuk akun ini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {aktivitasSaya.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {item.aksi}
                      </Badge>
                      <span className="font-mono text-xs text-slate-500">
                        {item.target}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-600">
                      {item.detail}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-600">
                    {formatTanggal(item.tanggal)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
