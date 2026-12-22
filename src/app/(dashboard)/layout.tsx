"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AccountStatusGuard } from "@/components/layout/account-status-guard";
import { BadgeProvider } from "@/components/shared/badge-provider";
import { QueryProvider } from "@/components/shared/query-provider";
import { canAccessPath, getDefaultPageForRole } from "@/config/navigation";
import { useLocalStorageValue } from "@/lib/use-local-storage";
import { registerRememberMeOffHandler } from "@/lib/auth";
import type { UserRole } from "@/lib/domain-helpers";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // NIP & role user login — dibaca sinkron dari localStorage via useSyncExternalStore
  // agar bebas double-effect/re-render saat pindah halaman dashboard.
  const nip = useLocalStorageValue("userNip");
  const storedRole = useLocalStorageValue("userRole");
  const role = (storedRole || null) as UserRole | null;

  // Redirect ke login jika belum ada role tersimpan di browser
  useEffect(() => {
    if (!localStorage.getItem("userRole")) {
      router.replace("/login");
    }
  }, [storedRole, router]);

  // Route protection — redirect ke 403 jika tidak punya akses
  useEffect(() => {
    if (!role) return;
    if (!canAccessPath(role, pathname, nip || null)) {
      router.replace("/403");
    }
  }, [role, nip, pathname, router]);

  // Redirect ke default page jika mengakses root dashboard
  useEffect(() => {
    if (!role) return;
    if (pathname === "/dashboard" || pathname === "/") {
      router.replace(getDefaultPageForRole(role));
    }
  }, [role, pathname, router]);

  // Pasang ulang handler "Ingat saya = OFF" setiap kali dashboard mount,
  // sehingga sesi ephemerel tetap sign-out saat tab ditutup walau page
  // sudah reload. Handler akan no-op otomatis bila pilihan ON.
  useEffect(() => {
    return registerRememberMeOffHandler();
  }, []);

  // Tampilkan loading saat role belum dimuat
  if (!role) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900"
      >
        <div className="flex flex-col items-center gap-3">
          <div
            aria-hidden="true"
            className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"
          />
          <p className="text-sm text-slate-600 dark:text-slate-400">Memuat dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <QueryProvider role={role} nip={nip}>
      <BadgeProvider>
        <a href="#main-content" className="skip-link">
          Lewati ke konten utama
        </a>
        <div className="flex h-screen overflow-x-clip app-shell">
          {/* Guard: pastikan akun masih aktif (jika dinonaktifkan, logout otomatis) */}
          <AccountStatusGuard />

          {/* Sidebar — desktop: fixed left | mobile: drawer overlay */}
          <Sidebar
            open={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
            role={role}
          />

          {/* Main wrapper — offset oleh lebar sidebar di desktop.
              `min-w-0` WAJIB: sebagai flex item, default `min-width: auto`
              membuatnya tidak mau menyempit di bawah lebar min-content
              elemen di dalamnya. Tanpa itu, konten lebar memaksa halaman
              ikut melebar dan bisa digeser ke samping. */}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col md:pl-64 app-shell-content">
            {/* Header — hamburger menu terhubung ke sidebar drawer */}
            <Header
              onMenuClick={() => setSidebarOpen(true)}
              role={role}
            />

            {/* Konten halaman — hanya area ini yang scroll.
                `min-w-0` + `overflow-x-clip` menjaga agar tidak ada
                elemen yang membuat halaman bisa digeser ke samping. */}
            <main
              id="main-content"
              tabIndex={-1}
              className="flex-1 overflow-y-auto overflow-x-clip min-w-0 bg-slate-50 dark:bg-slate-900 p-3 md:p-4 pb-20 md:pb-4 app-main focus:outline-none"
            >
              {children}
            </main>
          </div>

          {/* Mobile bottom nav — hanya tampil di layar kecil */}
          <MobileNav role={role} />
        </div>
      </BadgeProvider>
    </QueryProvider>
  );
}
