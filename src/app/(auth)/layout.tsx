import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export const metadata: Metadata = {
  title: "Masuk Akun",
  description:
    "Masuk ke Dashboard SIAP SAR (Sistem Informasi Aset Terpadu) Kantor Pencarian dan Pertolongan Kelas B Mamuju menggunakan NIP dan password.",
  alternates: {
    canonical: "/login",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
      {/* Theme toggle — fixed top-right */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>
      {children}
    </div>
  );
}
