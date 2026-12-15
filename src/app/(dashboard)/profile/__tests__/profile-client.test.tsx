import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ProfileClient } from "@/app/(dashboard)/profile/client";
import { QueryProvider } from "@/components/shared/query-provider";
import { getQueryClient, invalidateTables } from "@/lib/query-client";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import type { UserProfile } from "@/types/supabase";

const refreshMock = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), refresh: refreshMock }),
  usePathname: () => "/profile",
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

const SAMPLE_PROFILE: UserProfile = {
  id: "u-profile-1",
  nama: "Hasril, S.E.",
  nip: "198212022007121002",
  email: "hasril@basarnas.go.id",
  role: "OPERATOR_LAPANGAN",
  aktif: true,
  password_changed: false,
  created_at: "2026-01-10T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

function mockSupabaseForProfile() {
  const mockChannel: { on: jest.Mock; subscribe: jest.Mock } = {
    on: jest.fn(() => mockChannel),
    subscribe: jest.fn(() => mockChannel),
  };

  (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
    from: jest.fn((table: string) => {
      const payload =
        table === "asets"
          ? [
              {
                id: "ast-1",
                nama: "Rigid Inflatable Boat (RIB)",
                nama_referensi: "RIB 01 - 9 M",
                kode: "3020303040-000001",
                nup: "000001",
                kategori: "Kapal",
                status: "Standby",
                lokasi: "Pos SAR Majene",
                tanggal_penetapan: "2025-01-01",
                gambar: "",
                kondisi: "Baik",
                penanggung_jawab: "198212022007121002",
                keterangan: "",
              },
            ]
          : table === "activity_log"
            ? [
                {
                  id: "log-1",
                  user_id: "198212022007121002",
                  aksi: "UPDATE",
                  target: "checklist_harian",
                  detail: "Checklist harian RIB 01 selesai",
                  tanggal: "2026-12-10T02:00:00Z",
                },
              ]
            : [];

      const chain: {
        select: jest.Mock;
        neq: jest.Mock;
        order: jest.Mock;
        limit: jest.Mock;
        then: (
          onFulfilled?: (v: { data: unknown; error: null }) => unknown,
          onRejected?: (e: unknown) => unknown
        ) => Promise<unknown>;
      } = {
        select: jest.fn(() => chain),
        neq: jest.fn(() => chain),
        order: jest.fn(() => chain),
        limit: jest.fn(() => chain),
        then: (onFulfilled, onRejected) =>
          Promise.resolve({ data: payload, error: null }).then(onFulfilled, onRejected),
      };
      return chain;
    }),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
  });
}

describe("Halaman Profil (/profile)", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    getQueryClient().clear();
    localStorage.clear();
    mockSupabaseForProfile();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("menampilkan ringkasan akun, aset tanggung jawab, hak akses modul, dan aktivitas saya", async () => {
    render(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="198212022007121002">
        <ProfileClient initialProfile={SAMPLE_PROFILE} />
      </QueryProvider>
    );

    expect(screen.getByRole("heading", { name: "Hasril, S.E." })).toBeInTheDocument();
    expect(screen.getByText("198212022007121002")).toBeInTheDocument();
    expect(screen.getByText("Password Default")).toBeInTheDocument();
    expect(screen.getByText("Hak Akses Modul")).toBeInTheDocument();

    expect(await screen.findByText("RIB 01 - 9 M")).toBeInTheDocument();
    expect(await screen.findByText("Checklist harian RIB 01 selesai")).toBeInTheDocument();
  });

  it("menyimpan perubahan profil, memperbarui localStorage, dan meng-invalidate cache users", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        message: "Profil berhasil diperbarui",
        data: { ...SAMPLE_PROFILE, nama: "Hasril Baru, S.E." },
      }),
    } as Response);

    const user = userEvent.setup();
    render(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="198212022007121002">
        <ProfileClient initialProfile={SAMPLE_PROFILE} />
      </QueryProvider>
    );

    const namaInput = screen.getByLabelText("Nama Lengkap");
    await user.clear(namaInput);
    await user.type(namaInput, "Hasril Baru, S.E.");
    await user.click(screen.getByRole("button", { name: /Simpan Perubahan/i }));

    expect(await screen.findByText("Profil berhasil diperbarui!")).toBeInTheDocument();
    expect(localStorage.getItem("userNama")).toBe("Hasril Baru, S.E.");
    expect(invalidateTables).toHaveBeenCalledWith(["users"]);
    expect(refreshMock).toHaveBeenCalled();
  });

  it("mengubah password dan memperbarui badge keamanan akun menjadi Sudah Diubah", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ message: "Password berhasil diubah" }),
    } as Response);

    const user = userEvent.setup();
    render(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="198212022007121002">
        <ProfileClient initialProfile={SAMPLE_PROFILE} />
      </QueryProvider>
    );

    await user.click(screen.getByRole("button", { name: /Ganti Password/i }));
    await user.type(screen.getByLabelText("Password Saat Ini"), "passwordlama");
    await user.type(screen.getByLabelText("Password Baru"), "passwordbaru123");
    await user.type(screen.getByLabelText("Konfirmasi Password"), "passwordbaru123");
    await user.click(screen.getByRole("button", { name: "Ubah Password" }));

    await waitFor(() => {
      expect(screen.getByText("Password berhasil diubah!")).toBeInTheDocument();
    });
    expect(screen.getAllByText("Sudah Diubah").length).toBeGreaterThan(0);
  });
});

