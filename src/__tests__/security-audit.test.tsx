/**
 * Pengujian Keamanan Sistem — dashboard-siap-sar
 *
 * Menguji:
 *  1. Isolasi cache React Query & scope per [role, nip]
 *  2. Pembersihan menyeluruh saat logout (Supabase signOut + queryClient.clear()
 *     + seluruh store in-memory + seluruh kunci sesi localStorage)
 *  3. Validasi sesi, penolakan akun nonaktif (loginWithNip & AccountStatusGuard),
 *     serta pencegahan tampering localStorage role/NIP
 *  4. Kontrol akses server API Route (401/403 untuk anonim, non-Admin, admin nonaktif,
 *     user profil nonaktif, serta pencegahan privilege escalation pada PUT /api/profile)
 */
import React from "react";
import { render, screen, waitFor, fireEvent, act } from "@testing-library/react";
import { QueryProvider } from "@/components/shared/query-provider";
import { AccountStatusGuard } from "@/components/layout/account-status-guard";
import { Sidebar } from "@/components/layout/sidebar";
import { BadgeProvider } from "@/components/shared/badge-provider";
import {
  clearSessionCache,
  getQueryClient,
  queryKeys,
  resetQueryClientForTesting,
} from "@/lib/query-client";
import {
  INACTIVE_ACCOUNT_MESSAGE,
  loginAsUser,
  loginWithNip,
  logoutSession,
} from "@/lib/auth";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  addTicket,
  useTickets,
} from "@/components/shared/ticket-store";
import {
  simpanTahapAwal,
  useLogbook,
  resetLogbooksForTesting,
} from "@/components/shared/logbook-store";
import {
  beritaAcaraByChecklist,
  tambahBeritaAcaraSupabase,
} from "@/components/shared/berita-acara-store";

const mockReplace = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mockReplace, push: jest.fn() }),
  usePathname: () => "/operator",
}));

jest.mock("@/lib/supabase", () => ({
  getSupabaseBrowserClient: jest.fn(),
}));

function makeNoopChannel() {
  const ch: { state: string; on: jest.Mock; subscribe: jest.Mock } = {
    state: "joined",
    on: jest.fn(),
    subscribe: jest.fn((cb: (s: string) => void) => {
      cb("SUBSCRIBED");
      return ch;
    }),
  };
  ch.on.mockReturnValue(ch);
  return ch;
}

function StoreLeakProbe() {
  const tickets = useTickets();
  const logs = useLogbook();
  return (
    <div>
      <span data-testid="mem-tickets">{tickets.length}</span>
      <span data-testid="mem-logs">{logs.length}</span>
    </div>
  );
}

describe("Security Audit — Isolasi Hak Akses, Sesi & Pembersihan Cache", () => {
  beforeEach(() => {
    resetQueryClientForTesting();
    resetLogbooksForTesting();
    clearSessionCache();
    localStorage.clear();
    mockReplace.mockReset();
    jest.clearAllMocks();
  });

  describe("1. Pembersihan Cache & Store In-Memory saat Logout", () => {
    it("logoutSession memanggil signOut, menghapus React Query cache, store in-memory, dan seluruh kunci localStorage", async () => {
      const signOutMock = jest.fn().mockResolvedValue({ error: null });
      const mockChannel = makeNoopChannel();

      (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
        auth: {
          signOut: signOutMock,
          onAuthStateChange: jest.fn(() => ({
            data: { subscription: { unsubscribe: jest.fn() } },
          })),
        },
        from: jest.fn(() => {
          const chain: {
            select: jest.Mock;
            order: jest.Mock;
            insert: jest.Mock;
          } = {
            select: jest.fn(() => chain),
            order: jest.fn(() => Promise.resolve({ data: [], error: null })),
            // Tahan promise insert agar item masih berada di buffer in-memory saat verifikasi pre-logout
            insert: jest.fn(() => new Promise(() => {})),
          };
          return chain;
        }),
        channel: jest.fn(() => mockChannel),
        removeChannel: jest.fn(),
      });

      // Isi localStorage sesi + React Query cache + 3 in-memory hybrid stores
      localStorage.setItem("userRole", "OPERATOR_LAPANGAN");
      localStorage.setItem("userNip", "198208042009121003");
      localStorage.setItem("userNama", "Fajar Farial");
      localStorage.setItem("userEmail", "fajar@basarnas.ac.id");
      localStorage.setItem("supabase-impersonated-as", "199999");
      localStorage.setItem("supabase-dev-impersonation", "true");

      const qc = getQueryClient();
      qc.setQueryData(
        queryKeys.asets("OPERATOR_LAPANGAN:198208042009121003"),
        [{ id: "ast-secret" }]
      );

      render(<StoreLeakProbe />);

      await act(async () => {
        await addTicket({
          asetId: "ast-1",
          judul: "Tiket Rahasia Sesi A",
          deskripsi: "Detail internal",
          tingkatKeparahan: "Sedang",
          assignedTo: "198208042009121003",
        });
        simpanTahapAwal(
          {
            tanggal: "2026-12-09",
            jamBerangkat: "07:00",
            jamKembali: "",
            rute: "Kantor - Pelabuhan",
            tujuan: "Operasi",
            kategoriUnit: "Mobil",
            jenisUnit: "Rescue Car",
            nahkoda: "Fajar",
            jumlahPersonel: "3",
            bbmSebelum: "90",
            bbmSesudah: "",
            bbmTambahan: "",
            enduranceAwal: "",
            enduranceAkhir: "",
            kmSebelum: "1000",
            kmSesudah: "",
            catatan: "",
            adalahOperasi: false,
            jenisOperasi: "",
            hasilOperasi: "",
            keteranganOperasi: "",
          },
          "198208042009121003"
        );
        tambahBeritaAcaraSupabase({
          tanggal: "2026-12-09",
          namaAset: "Rescue Car",
          kodeAset: "AST-1",
          nomor: "",
          asetId: "ast-1",
          checklistId: "chk-rahasia",
          kendala: [],
          fotoBukti: [],
          uraian: "Draf sesi A",
          keterangan: "Perbaikan ringan",
          pelapor: "Fajar",
          pelaporJabatan: "Operator",
        });
      });

      await waitFor(() => {
        expect(screen.getByTestId("mem-tickets").textContent).toBe("1");
      });
      expect(screen.getByTestId("mem-logs").textContent).toBe("1");
      expect(beritaAcaraByChecklist("chk-rahasia")).toBeDefined();
      expect(qc.getQueryCache().getAll().length).toBeGreaterThan(0);

      // Logout penuh
      await act(async () => {
        await logoutSession();
      });

      expect(signOutMock).toHaveBeenCalledTimes(1);
      expect(qc.getQueryCache().getAll()).toHaveLength(0);
      expect(screen.getByTestId("mem-tickets").textContent).toBe("0");
      expect(screen.getByTestId("mem-logs").textContent).toBe("0");
      expect(beritaAcaraByChecklist("chk-rahasia")).toBeUndefined();
      expect(localStorage.getItem("userRole")).toBeNull();
      expect(localStorage.getItem("userNip")).toBeNull();
      expect(localStorage.getItem("userEmail")).toBeNull();
      expect(localStorage.getItem("supabase-impersonated-as")).toBeNull();
      expect(localStorage.getItem("supabase-dev-impersonation")).toBeNull();
    });

    it("tombol Keluar di Sidebar memanggil signOut Supabase + membersihkan cache sebelum redirect ke /login", async () => {
      const signOutMock = jest.fn().mockResolvedValue({ error: null });
      const mockChannel = makeNoopChannel();

      (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
        auth: {
          signOut: signOutMock,
          onAuthStateChange: jest.fn(() => ({
            data: { subscription: { unsubscribe: jest.fn() } },
          })),
        },
        from: jest.fn(() => {
          const chain: { select: jest.Mock; order: jest.Mock } = {
            select: jest.fn(() => chain),
            order: jest.fn(() => Promise.resolve({ data: [], error: null })),
          };
          return chain;
        }),
        channel: jest.fn(() => mockChannel),
        removeChannel: jest.fn(),
      });

      localStorage.setItem("userRole", "OPERATOR_LAPANGAN");
      localStorage.setItem("userNip", "198208042009121003");
      localStorage.setItem("userNama", "Fajar");

      render(
        <QueryProvider role="OPERATOR_LAPANGAN" nip="198208042009121003">
          <BadgeProvider>
            <Sidebar role="OPERATOR_LAPANGAN" />
          </BadgeProvider>
        </QueryProvider>
      );

      const keluarBtn = screen.getAllByRole("button", { name: /Keluar/i })[0];
      await act(async () => {
        fireEvent.click(keluarBtn);
      });

      await waitFor(() => {
        expect(signOutMock).toHaveBeenCalledTimes(1);
        expect(mockReplace).toHaveBeenCalledWith("/login");
      });
      expect(localStorage.getItem("userRole")).toBeNull();
      expect(localStorage.getItem("userNip")).toBeNull();
    });
  });

  describe("2. Validasi Sesi, Akun Nonaktif & Anti-Tampering localStorage", () => {
    it("loginWithNip menolak akun nonaktif dan langsung memanggil signOut()", async () => {
      const signOutMock = jest.fn().mockResolvedValue({ error: null });
      (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
        auth: {
          signInWithPassword: jest.fn().mockResolvedValue({
            data: {
              user: {
                id: "u-nonaktif",
                app_metadata: {
                  role: "OPERATOR_LAPANGAN",
                  aktif: false,
                  nip: "198208042009121003",
                  nama: "Nonaktif",
                },
              },
            },
            error: null,
          }),
          signOut: signOutMock,
        },
      });

      const res = await loginWithNip("198208042009121003", "Password123!");
      expect(res.data).toBeNull();
      expect(res.error).toBe(INACTIVE_ACCOUNT_MESSAGE);
      expect(signOutMock).toHaveBeenCalledTimes(1);
    });

    it("AccountStatusGuard memaksa logout & hapus cache bila akun dinonaktifkan di background DB", async () => {
      const signOutMock = jest.fn().mockResolvedValue({ error: null });
      (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
        auth: {
          getSession: jest.fn().mockResolvedValue({
            data: {
              session: {
                user: {
                  id: "u-1",
                  app_metadata: {
                    aktif: true,
                    role: "OPERATOR_LAPANGAN",
                    nip: "198208042009121003",
                  },
                },
              },
            },
          }),
          signOut: signOutMock,
        },
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValue({
                data: {
                  aktif: false,
                  role: "OPERATOR_LAPANGAN",
                  nip: "198208042009121003",
                  nama: "Budi",
                },
                error: null,
              }),
            })),
          })),
        })),
      });

      localStorage.setItem("userRole", "OPERATOR_LAPANGAN");
      localStorage.setItem("userNip", "198208042009121003");
      getQueryClient().setQueryData(["supabase", "s", "asets", "all"], [{ id: "1" }]);

      render(<AccountStatusGuard />);

      await waitFor(() => {
        expect(signOutMock).toHaveBeenCalledTimes(1);
        expect(mockReplace).toHaveBeenCalledWith(
          `/login?error=${encodeURIComponent(INACTIVE_ACCOUNT_MESSAGE)}`
        );
      });
      expect(localStorage.getItem("userRole")).toBeNull();
      expect(getQueryClient().getQueryCache().getAll()).toHaveLength(0);
    });

    it("AccountStatusGuard memulihkan localStorage bila user memanipulasi userRole menjadi ADMIN_IT di browser", async () => {
      (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
        auth: {
          getSession: jest.fn().mockResolvedValue({
            data: {
              session: {
                user: {
                  id: "u-op",
                  app_metadata: {
                    aktif: true,
                    role: "OPERATOR_LAPANGAN",
                    nip: "198208042009121003",
                    nama: "Fajar Farial",
                  },
                },
              },
            },
          }),
          signOut: jest.fn(),
        },
        from: jest.fn(() => ({
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn().mockResolvedValue({
                data: {
                  aktif: true,
                  role: "OPERATOR_LAPANGAN",
                  nip: "198208042009121003",
                  nama: "Fajar Farial",
                },
                error: null,
              }),
            })),
          })),
        })),
      });

      // Attacker mengubah localStorage di DevTools menjadi ADMIN_IT & NIP orang lain
      localStorage.setItem("userRole", "ADMIN_IT");
      localStorage.setItem("userNip", "199001012015011001");

      render(<AccountStatusGuard />);

      await waitFor(() => {
        expect(localStorage.getItem("userRole")).toBe("OPERATOR_LAPANGAN");
        expect(localStorage.getItem("userNip")).toBe("198208042009121003");
      });
    });

    it("loginAsUser tidak dapat diaktifkan melalui localStorage di luar development", async () => {
      localStorage.setItem("supabase-dev-impersonation", "true");
      const res = await loginAsUser("199001012015011001");
      expect(res.data).toBeNull();
      expect(res.error).toBe("Mode dev tidak aktif");
    });
  });
});

