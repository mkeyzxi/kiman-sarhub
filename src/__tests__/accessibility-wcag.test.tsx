import fs from "node:fs";
import path from "node:path";
import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockPush = jest.fn();
const mockReplace = jest.fn();
let mockPathname = "/operator";

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    back: jest.fn(),
  }),
  usePathname: () => mockPathname,
  useSearchParams: () => new URLSearchParams(),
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
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockResolvedValue({ data: [], error: null }),
      maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
    })),
  }),
}));

jest.mock("@/components/shared/use-supabase-data", () => ({
  useNotifications: () => ({
    data: [
      {
        id: "n-1",
        judul: "Pengingat Checklist",
        pesan: "Unit Rescue Car 01 belum diperiksa",
        tipe: "warning",
        dibaca: false,
        tanggal: "2026-12-15",
      },
    ],
    loading: false,
    error: null,
    refetch: jest.fn(),
  }),
}));

jest.mock("@/components/shared/badge-provider", () => ({
  BadgeProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useBadges: () => ({ maintenance: 2, beritaAcara: 1 }),
}));

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Pagination } from "@/components/ui/pagination";
import { Badge } from "@/components/ui/badge";
import { ConfirmDeleteModal } from "@/components/shared/confirm-delete-modal";
import ResponsiveTable from "@/components/shared/responsive-table";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import DashboardLayout from "@/app/(dashboard)/layout";
import LoginPage from "@/app/(auth)/login/page";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Standar Aksesibilitas WCAG 2.1 AA", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    mockPathname = "/operator";
  });

  it("token warna primer dan latar pada globals.css memenuhi kontras minimal >= 4.5:1", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/app/globals.css"),
      "utf8"
    );
    const primary = css.match(/--color-primary:\s*(#[0-9a-fA-F]{6})/)?.[1];
    const primaryLight = css.match(
      /--color-primary-light:\s*(#[0-9a-fA-F]{6})/
    )?.[1];
    const background = css.match(/--background:\s*(#[0-9a-fA-F]{6})/)?.[1];
    const foreground = css.match(/--foreground:\s*(#[0-9a-fA-F]{6})/)?.[1];

    expect(primary).toBeDefined();
    expect(primaryLight).toBeDefined();
    expect(background).toBeDefined();
    expect(foreground).toBeDefined();

    // Teks putih di atas bg-primary harus >= 4.5:1
    expect(contrastRatio("#ffffff", primary!)).toBeGreaterThanOrEqual(4.5);
    // Teks primary di atas putih dan primary-light harus >= 4.5:1
    expect(contrastRatio(primary!, "#ffffff")).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(primary!, primaryLight!)).toBeGreaterThanOrEqual(4.5);
    // Teks foreground di atas background harus >= 4.5:1
    expect(contrastRatio(foreground!, background!)).toBeGreaterThanOrEqual(4.5);
    // Mendukung preferensi reduced-motion (WCAG 2.3.3) dan skip-link (WCAG 2.4.1)
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain(".skip-link");
  });

  it("DashboardLayout menyediakan skip link, main landmark fokus, navigasi utama, dan tidak memakai <h1> di sidebar", () => {
    localStorage.setItem("userRole", "OPERATOR_LAPANGAN");
    localStorage.setItem("userNip", "199001012015011001");

    render(
      <DashboardLayout>
        <div>
          <h1>Dashboard Operasional</h1>
        </div>
      </DashboardLayout>
    );

    const skipLink = screen.getByRole("link", {
      name: /lewati ke konten utama/i,
    });
    expect(skipLink).toHaveAttribute("href", "#main-content");

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");

    // Hanya ada satu <h1> pada halaman (bukan duplikat dari Sidebar)
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const nav = screen.getByRole("navigation", { name: /navigasi utama/i });
    expect(nav).toBeInTheDocument();

    const activeLink = within(nav).getByRole("link", {
      name: /dashboard operasional/i,
    });
    expect(activeLink).toHaveAttribute("aria-current", "page");
  });

  it("Sidebar mobile drawer dapat ditutup dengan tombol Escape dan memiliki role dialog", () => {
    const onClose = jest.fn();
    render(<Sidebar open={true} onClose={onClose} role="ADMIN_IT" />);

    const drawer = screen.getByRole("dialog", { name: /menu navigasi/i });
    expect(drawer).toHaveAttribute("aria-modal", "true");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Header membekali kontrol pencarian, Scan QR, dan notifikasi dengan label & status ARIA", async () => {
    const user = userEvent.setup();
    render(<Header role="OPERATOR_LAPANGAN" onMenuClick={jest.fn()} />);

    expect(
      screen.getByRole("searchbox", { name: /cari aset atau tiket/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /scan qr aset/i })
    ).toBeInTheDocument();

    const notifBtn = screen.getByRole("button", {
      name: /notifikasi \(1 belum dibaca\)/i,
    });
    expect(notifBtn).toHaveAttribute("aria-expanded", "false");
    expect(notifBtn).toHaveAttribute("aria-haspopup", "true");

    await user.click(notifBtn);
    expect(notifBtn).toHaveAttribute("aria-expanded", "true");
    expect(
      screen.getByRole("region", { name: /daftar notifikasi/i })
    ).toBeInTheDocument();
  });

  it("LoginPage memiliki main landmark, 1 <h1>, aria-describedby pada NIP, dan toggle password berlabel", async () => {
    const user = userEvent.setup();
    render(<LoginPage />);

    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);

    const nipInput = screen.getByLabelText("NIP");
    expect(nipInput).toHaveAttribute("aria-describedby", "nip-help");

    const toggleBtn = screen.getByRole("button", {
      name: /tampilkan password/i,
    });
    expect(toggleBtn).toHaveAttribute("aria-pressed", "false");

    await user.click(toggleBtn);
    expect(
      screen.getByRole("button", { name: /sembunyikan password/i })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("Dialog menghubungkan aria-labelledby/aria-describedby otomatis dan menutup saat Escape", () => {
    const onOpenChange = jest.fn();
    render(
      <Dialog open={true} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogTitle>Konfirmasi Aset</DialogTitle>
          <DialogDescription>Periksa detail sebelum lanjut.</DialogDescription>
        </DialogContent>
      </Dialog>
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");

    const title = screen.getByText("Konfirmasi Aset");
    const desc = screen.getByText("Periksa detail sebelum lanjut.");
    expect(dialog).toHaveAttribute("aria-labelledby", title.id);
    expect(dialog).toHaveAttribute("aria-describedby", desc.id);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("ConfirmDeleteModal memakai role alertdialog dan dapat ditutup dengan tombol Escape", () => {
    const onCancel = jest.fn();
    render(
      <ConfirmDeleteModal
        title="Hapus Berita Acara"
        message="Data akan dihapus permanen."
        onConfirm={jest.fn()}
        onCancel={onCancel}
      />
    );

    const modal = screen.getByRole("alertdialog");
    expect(modal).toHaveAttribute("aria-modal", "true");
    expect(modal).toHaveAttribute("aria-labelledby");
    expect(modal).toHaveAttribute("aria-describedby");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("Tabs mendukung role tablist/tabpanel dan navigasi panah keyboard", async () => {
    render(
      <Tabs defaultValue="satu">
        <TabsList aria-label="Kategori">
          <TabsTrigger value="satu">Tab Satu</TabsTrigger>
          <TabsTrigger value="dua">Tab Dua</TabsTrigger>
        </TabsList>
        <TabsContent value="satu">Konten Satu</TabsContent>
        <TabsContent value="dua">Konten Dua</TabsContent>
      </Tabs>
    );

    expect(screen.getByRole("tablist")).toBeInTheDocument();
    const tab1 = screen.getByRole("tab", { name: "Tab Satu" });
    const tab2 = screen.getByRole("tab", { name: "Tab Dua" });
    expect(tab1).toHaveAttribute("aria-selected", "true");

    tab1.focus();
    fireEvent.keyDown(tab1, { key: "ArrowRight" });
    expect(tab2).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Konten Dua");
  });

  it("Pagination dan ResponsiveTable mendukung landmark nav, aria-current, dan aktivasi baris via keyboard", () => {
    const onRowClick = jest.fn();
    const rows = [{ id: "1", nama: "Rescue Car 01" }];

    render(
      <>
        <ResponsiveTable
          data={rows}
          getKey={(r) => r.id}
          cardTitle={(r) => r.nama}
          fields={[{ key: "nama", header: "Nama Unit", render: (r) => r.nama }]}
          onRowClick={onRowClick}
        />
        <Pagination
          currentPage={2}
          totalPages={4}
          totalItems={40}
          pageSize={10}
          startItem={11}
          endItem={20}
          hasPrevious={true}
          hasNext={true}
          onPageChange={jest.fn()}
          onPageSizeChange={jest.fn()}
        />
      </>
    );

    const dataRow = screen.getAllByRole("row")[1];
    expect(dataRow).toHaveAttribute("tabindex", "0");
    fireEvent.keyDown(dataRow, { key: "Enter" });
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);

    expect(
      screen.getByRole("navigation", { name: /navigasi halaman/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: /jumlah item per halaman/i })
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Halaman 2" })).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  it("Badge varian semantik memakai kelas teks kontras tinggi", () => {
    const { rerender } = render(<Badge variant="success">Standby</Badge>);
    expect(screen.getByText("Standby")).toHaveClass("text-emerald-700");
    rerender(<Badge variant="warning">Diproses</Badge>);
    expect(screen.getByText("Diproses")).toHaveClass("text-amber-800");
    rerender(<Badge variant="danger">Rusak</Badge>);
    expect(screen.getByText("Rusak")).toHaveClass("text-rose-700");
  });
});

