import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, screen } from "@testing-library/react";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
  }),
  usePathname: () => "/operator",
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({
    priority: _priority,
    ...props
  }: React.ImgHTMLAttributes<HTMLImageElement> & { priority?: boolean }) => {
    void _priority;
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    return <img {...props} />;
  },
}));

const mockChannel = {
  on: jest.fn().mockReturnThis(),
  subscribe: jest.fn().mockReturnValue({}),
};

jest.mock("@/lib/supabase", () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      getUser: jest.fn().mockResolvedValue({ data: { user: null } }),
      onAuthStateChange: jest.fn().mockReturnValue({
        data: { subscription: { unsubscribe: jest.fn() } },
      }),
    },
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
  }),
}));

jest.mock("@/components/shared/use-supabase-data", () => ({
  useNotifications: () => ({
    data: [],
    loading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock("@/components/shared/badge-provider", () => ({
  BadgeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useBadges: () => ({ maintenance: 0, beritaAcara: 0 }),
}));

import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { metadata as authMetadata } from "@/app/(auth)/layout";
import { metadata as operatorMetadata } from "@/app/(dashboard)/operator/layout";
import { metadata as bmnMetadata } from "@/app/(dashboard)/bmn/layout";
import { metadata as pimpinanMetadata } from "@/app/(dashboard)/pimpinan/layout";
import { metadata as adminMetadata } from "@/app/(dashboard)/admin/layout";
import { metadata as profileMetadata } from "@/app/(dashboard)/profile/layout";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { KopSuratDokumen } from "@/components/shared/kop-surat-dokumen";

describe("SEO Metadata, Semantic Links/Buttons & Alt Text", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  it("robots.ts mengizinkan /login dan memblokir endpoint API & rute internal", () => {
    const config = robots();
    const rule = Array.isArray(config.rules) ? config.rules[0] : config.rules;
    expect(rule?.allow).toContain("/");
    expect(rule?.allow).toContain("/login");
    expect(rule?.disallow).toEqual(
      expect.arrayContaining(["/api/", "/operator/", "/bmn/", "/pimpinan/", "/admin/"])
    );
    expect(config.sitemap).toMatch(/\/sitemap\.xml$/);
  });

  it("sitemap.ts menyertakan halaman masuk publik dengan prioritas dan lastModified", () => {
    const entries = sitemap();
    expect(entries).toHaveLength(1);
    expect(entries[0]?.url).toMatch(/\/login$/);
    expect(entries[0]?.priority).toBe(1);
    expect(entries[0]?.lastModified).toBeInstanceOf(Date);
  });

  it("root layout menyertakan canonical dan JSON-LD GovernmentOrganization + WebApplication", () => {
    const layoutSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/layout.tsx"),
      "utf8"
    );
    expect(layoutSource).toContain("application/ld+json");
    expect(layoutSource).toContain("GovernmentOrganization");
    expect(layoutSource).toContain("WebApplication");
    expect(layoutSource).toContain("canonical");
  });

  it("setiap segmen rute mengekspor metadata title & description yang deskriptif", () => {
    expect(authMetadata.title).toBe("Masuk Akun");
    expect(authMetadata.robots).toEqual({ index: true, follow: true });

    for (const meta of [
      operatorMetadata,
      bmnMetadata,
      pimpinanMetadata,
      adminMetadata,
      profileMetadata,
    ]) {
      expect(typeof meta.title).toBe("string");
      expect(typeof meta.description).toBe("string");
      expect((meta.description ?? "").length).toBeGreaterThan(20);
      expect(meta.robots).toEqual({ index: false, follow: false });
    }
  });

  it("src/proxy.ts tidak mencegat /robots.txt dan /sitemap.xml", () => {
    const proxySource = fs.readFileSync(
      path.join(process.cwd(), "src/proxy.ts"),
      "utf8"
    );
    expect(proxySource).toContain("robots\\\\.txt");
    expect(proxySource).toContain("sitemap\\\\.xml");
  });

  it("semua link, tombol, dan gambar pada navigasi & kop surat memiliki penjelasan yang bermakna", () => {
    localStorage.setItem("userNama", "Budi Santoso");
    render(
      <>
        <Sidebar role="OPERATOR_LAPANGAN" open={false} />
        <Header role="OPERATOR_LAPANGAN" onMenuClick={jest.fn()} />
        <MobileNav role="OPERATOR_LAPANGAN" />
        <KopSuratDokumen />
      </>
    );

    const profileLink = screen.getByRole("link", {
      name: /buka halaman profil budi santoso/i,
    });
    expect(profileLink).toHaveAttribute(
      "title",
      expect.stringMatching(/profil akun/i)
    );

    const qrButton = screen.getByRole("button", { name: /scan qr aset/i });
    expect(qrButton).toHaveAttribute(
      "title",
      expect.stringMatching(/pindai qr code aset/i)
    );

    const logoutButton = screen.getByRole("button", {
      name: /keluar dari sesi aplikasi/i,
    });
    expect(logoutButton).toHaveAttribute(
      "title",
      expect.stringMatching(/akhiri sesi/i)
    );

    const imgs = screen.getAllByRole("img");
    expect(imgs.length).toBeGreaterThanOrEqual(2);
    for (const img of imgs) {
      const alt = img.getAttribute("alt") ?? "";
      expect(alt.trim().length).toBeGreaterThan(5);
    }
  });
});

