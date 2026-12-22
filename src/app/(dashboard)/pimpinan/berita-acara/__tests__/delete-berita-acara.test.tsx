import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryProvider } from "@/components/shared/query-provider";
import { getQueryClient, invalidateTables } from "@/lib/query-client";
import { hapusBeritaAcara } from "@/components/shared/use-supabase-data";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import BeritaAcaraPimpinanPage from "@/app/(dashboard)/pimpinan/berita-acara/page";

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => "/pimpinan/berita-acara",
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

jest.mock("@/lib/supabase", () => ({
  getSupabaseBrowserClient: jest.fn(),
}));

jest.mock("@/lib/query-client", () => {
  const actual = jest.requireActual("@/lib/query-client");
  return {
    ...actual,
    invalidateTables: jest.fn().mockResolvedValue(undefined),
  };
});

function createMockSupabase(initialRows: Record<string, unknown>[]) {
  const dbRows = [...initialRows];
  const mockChannel: { on: jest.Mock; subscribe: jest.Mock } = {
    on: jest.fn(() => mockChannel),
    subscribe: jest.fn(() => mockChannel),
  };

  return {
    dbRows,
    client: {
      from: jest.fn((table: string) => ({
        select: jest.fn(() => ({
          order: jest.fn(() =>
            Promise.resolve({
              data: table === "berita_acara" ? [...dbRows] : [],
              error: null,
            })
          ),
        })),
        delete: jest.fn(() => ({
          eq: jest.fn((_col: string, id: string) => ({
            select: jest.fn(() => {
              const idx = dbRows.findIndex((r) => r.id === id);
              if (idx === -1) {
                return Promise.resolve({ data: [], error: null });
              }
              const [removed] = dbRows.splice(idx, 1);
              return Promise.resolve({ data: [{ id: removed.id }], error: null });
            }),
          })),
        })),
      })),
      channel: jest.fn(() => mockChannel),
      removeChannel: jest.fn(),
    },
  };
}

describe("Hapus Berita Acara pada /pimpinan/berita-acara & hapusBeritaAcara", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    getQueryClient().clear();
    localStorage.clear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it("hapusBeritaAcara mengembalikan false saat jaringan fallback ke RLS dan 0 baris terhapus", async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    const { client } = createMockSupabase([]);
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(client);

    const ok = await hapusBeritaAcara("ba-tidak-terhapus");
    expect(ok).toBe(false);
    expect(invalidateTables).not.toHaveBeenCalled();
  });

  it("hapusBeritaAcara meneruskan error server saat endpoint gagal dan RLS fallback menolak", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: "Server error" }),
    } as Response);

    const { client } = createMockSupabase([]);
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(client);

    await expect(hapusBeritaAcara("ba-tidak-terhapus")).rejects.toThrow(/Server error/i);
    expect(invalidateTables).not.toHaveBeenCalled();
  });

  it("ADMIN_IT dapat menghapus berita acara di /pimpinan/berita-acara setelah konfirmasi dan baris hilang dari daftar", async () => {
    localStorage.setItem("userRole", "ADMIN_IT");
    localStorage.setItem("userNip", "199001012015011001");

    const { client, dbRows } = createMockSupabase([
      {
        id: "ba-99",
        tanggal: "2026-12-10",
        nama_aset: "Rescue Boat 01",
        kode_aset: "RB-01",
        nomor: "BA/099/SAR/2026",
        status: "Diproses",
        pengaju_nama: "Operator A",
        pelapor: "Operator A",
      },
    ]);
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(client);

    global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      if (init?.method === "DELETE" && String(input).includes("/api/bmn/berita-acara/ba-99")) {
        const idx = dbRows.findIndex((r) => r.id === "ba-99");
        if (idx !== -1) dbRows.splice(idx, 1);
        return {
          ok: true,
          status: 200,
          json: async () => ({ message: "OK", id: "ba-99" }),
        } as Response;
      }
      return {
        ok: false,
        status: 500,
        json: async () => ({ error: "Unexpected fetch" }),
      } as Response;
    }) as typeof fetch;

    const user = userEvent.setup();
    render(
      <QueryProvider role="ADMIN_IT" nip="199001012015011001">
        <BeritaAcaraPimpinanPage />
      </QueryProvider>
    );

    const deleteBtn = await screen.findByRole("button", { name: /Hapus Rescue Boat 01/i });
    await user.click(deleteBtn);

    const confirmBtn = await screen.findByRole("button", { name: /^Hapus$/i });
    await user.click(confirmBtn);

    await waitFor(() => {
      expect(dbRows).toHaveLength(0);
    });
    expect(invalidateTables).toHaveBeenCalledWith(["berita_acara", "activity_log"]);
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    });
  });

  it("KAKANSAR tidak melihat tombol hapus di /pimpinan/berita-acara", async () => {
    localStorage.setItem("userRole", "KAKANSAR");
    localStorage.setItem("userNip", "197501012000011001");

    const { client } = createMockSupabase([
      {
        id: "ba-88",
        tanggal: "2026-12-10",
        nama_aset: "Rescue Car Type II",
        kode_aset: "RC-02",
        nomor: "BA/088/SAR/2026",
        status: "Diproses",
        pengaju_nama: "Operator B",
        pelapor: "Operator B",
      },
    ]);
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(client);

    render(
      <QueryProvider role="KAKANSAR" nip="197501012000011001">
        <BeritaAcaraPimpinanPage />
      </QueryProvider>
    );

    expect(
      await screen.findByRole("button", {
        name: /Lihat detail berita acara Rescue Car Type II/i,
      })
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Hapus Rescue Car Type II/i })).not.toBeInTheDocument();
  });
});

