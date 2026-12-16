import type { Metadata } from "next";
import type { ReactNode } from "react";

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
    <div className="flex min-h-screen items-center justify-center bg-slate-50">
      {children}
    </div>
  );
}
