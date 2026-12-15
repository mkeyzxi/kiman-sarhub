import type { ReactNode } from "react";

export default function ErrorsLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50">
      {children}
    </main>
  );
}
