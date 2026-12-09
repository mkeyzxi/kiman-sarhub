/**
 * @jest-environment node
 *
 * Pengujian Keamanan & QA API Route Server — dashboard-siap-sar
 *
 * Menguji:
 *  1. Penolakan request anonim (401/403) pada semua endpoint sensitif
 *  2. Isolasi role ADMIN_IT vs non-ADMIN_IT & ADMIN_IT nonaktif (aktif=false)
 *  3. Penolakan user nonaktif pada /api/profile & /api/profile/password
 *  4. Pencegahan privilege escalation (abaikan role/nip/aktif di PUT /api/profile)
 *  5. QA Admin IT: PUT /api/pengguna/[id] menyinkronkan auth.users.email saat NIP berubah
 */
import { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  createSupabaseAdminClient,
  getAuthenticatedUser,
} from "@/lib/supabase-server";
import { GET as getUsers, POST as createUser } from "@/app/api/pengguna/route";
import { PUT as adminUpdateUser } from "@/app/api/pengguna/[id]/route";
import { POST as resetUserPassword } from "@/app/api/pengguna/[id]/password/route";
import { GET as getProfile, PUT as updateProfile } from "@/app/api/profile/route";
import { POST as changeOwnPassword } from "@/app/api/profile/password/route";
import { DELETE as deleteMaintenanceTicket } from "@/app/api/bmn/maintenance/[id]/route";

jest.mock("@/lib/supabase-server", () => ({
  getAuthenticatedUser: jest.fn(),
  createServerSupabaseClient: jest.fn(),
  createSupabaseAdminClient: jest.fn(),
}));

jest.mock("@supabase/supabase-js", () => ({
  createClient: jest.fn(),
}));

jest.mock("@/lib/activity-logger-server", () => ({
  logCreateServer: jest.fn().mockResolvedValue(undefined),
  logUpdateServer: jest.fn().mockResolvedValue(undefined),
  logDeleteServer: jest.fn().mockResolvedValue(undefined),
  nipDariUser: jest.fn(() => "199001012015011001"),
}));

describe("Keamanan & QA API Route Server", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("menolak request anonim (tanpa sesi) ke semua endpoint sensitif", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue(null);

    expect((await getUsers()).status).toBe(403);
    expect(
      (
        await createUser(
          new NextRequest("http://localhost:3000/api/pengguna", {
            method: "POST",
            body: JSON.stringify({}),
          })
        )
      ).status
    ).toBe(403);
    expect((await getProfile()).status).toBe(401);
    expect(
      (
        await updateProfile(
          new Request("http://localhost:3000/api/profile", {
            method: "PUT",
            body: JSON.stringify({ nama: "Hacker" }),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await deleteMaintenanceTicket(
          new NextRequest("http://localhost:3000/api/bmn/maintenance/t-1", {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: "t-1" }) }
        )
      ).status
    ).toBe(401);
  });

  it("menolak OPERATOR_LAPANGAN dan ADMIN_IT nonaktif mengakses /api/pengguna*", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue({ id: "u-target" });

    (createClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            maybeSingle: jest.fn().mockResolvedValue({
              data: { role: "OPERATOR_LAPANGAN", aktif: true },
              error: null,
            }),
          })),
        })),
      })),
    });

    expect((await getUsers()).status).toBe(403);

    (createClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            maybeSingle: jest.fn().mockResolvedValue({
              data: { role: "ADMIN_IT", aktif: false },
              error: null,
            }),
          })),
        })),
      })),
    });

    expect((await getUsers()).status).toBe(403);
    expect(
      (
        await resetUserPassword(
          new NextRequest("http://localhost:3000/api/pengguna/u-2/password", {
            method: "POST",
            body: JSON.stringify({ newPassword: "PasswordBaru123!" }),
          }),
          { params: Promise.resolve({ id: "u-2" }) }
        )
      ).status
    ).toBe(403);
  });

  it("menolak user nonaktif pada /api/profile* dan mengabaikan field eskalasi role/nip di PUT /api/profile", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue({
      id: "u-self",
      email: "198208042009121003@basarnas.ac.id",
    });

    (createSupabaseAdminClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn().mockResolvedValue({
              data: { id: "u-self", aktif: false },
              error: null,
            }),
            maybeSingle: jest.fn().mockResolvedValue({
              data: { aktif: false },
              error: null,
            }),
          })),
        })),
      })),
    });

    expect((await getProfile()).status).toBe(403);
    expect(
      (
        await updateProfile(
          new Request("http://localhost:3000/api/profile", {
            method: "PUT",
            body: JSON.stringify({ nama: "Baru" }),
          })
        )
      ).status
    ).toBe(403);
    expect(
      (
        await changeOwnPassword(
          new Request("http://localhost:3000/api/profile/password", {
            method: "POST",
            body: JSON.stringify({
              currentPassword: "OldPassword1!",
              newPassword: "NewPassword1!",
            }),
          })
        )
      ).status
    ).toBe(403);

    let capturedUpdate: Record<string, unknown> | null = null;
    (createSupabaseAdminClient as jest.Mock).mockReturnValue({
      from: jest.fn(() => ({
        select: jest.fn(() => ({
          eq: jest.fn(() => ({
            maybeSingle: jest.fn().mockResolvedValue({
              data: { aktif: true },
              error: null,
            }),
          })),
        })),
        update: jest.fn((payload: Record<string, unknown>) => {
          capturedUpdate = payload;
          return {
            eq: jest.fn(() => ({
              select: jest.fn(() => ({
                single: jest.fn().mockResolvedValue({
                  data: { id: "u-self", nama: "Fajar Baru", role: "OPERATOR_LAPANGAN" },
                  error: null,
                }),
              })),
            })),
          };
        }),
      })),
      auth: {
        admin: {
          getUserById: jest.fn().mockResolvedValue({
            data: { user: { app_metadata: { role: "OPERATOR_LAPANGAN" } } },
          }),
          updateUserById: jest.fn().mockResolvedValue({ error: null }),
        },
      },
    });

    const res = await updateProfile(
      new Request("http://localhost:3000/api/profile", {
        method: "PUT",
        body: JSON.stringify({
          nama: "Fajar Baru",
          role: "ADMIN_IT",
          nip: "0000000000000000",
          aktif: true,
        }),
      })
    );
    expect(res.status).toBe(200);
    expect(capturedUpdate).not.toHaveProperty("role");
    expect(capturedUpdate).not.toHaveProperty("nip");
    expect(capturedUpdate).not.toHaveProperty("aktif");
    expect(capturedUpdate).toMatchObject({ nama: "Fajar Baru" });
  });

  it("PUT /api/pengguna/[id] mendeteksi NIP lama sebelum update & memperbarui email internal auth", async () => {
    (getAuthenticatedUser as jest.Mock).mockResolvedValue({
      id: "admin-uuid-1",
      email: "199001012015011001@basarnas.ac.id",
    });

    const authUpdateMock = jest.fn().mockResolvedValue({ error: null });
    const getUserByIdMock = jest.fn().mockResolvedValue({
      data: { user: { app_metadata: { provider: "email" } } },
    });
    let storedNip = "198208042009121003";

    const adminMock = {
      from: jest.fn((table: string) => {
        if (table !== "users") return {};
        const chain: {
          select: jest.Mock;
          update: jest.Mock;
          eq: jest.Mock;
          neq: jest.Mock;
          maybeSingle: jest.Mock;
          single: jest.Mock;
        } = {
          select: jest.fn((cols: string) => {
            chain.maybeSingle.mockImplementation(() => {
              if (cols === "role, aktif") {
                return Promise.resolve({
                  data: { role: "ADMIN_IT", aktif: true },
                  error: null,
                });
              }
              if (cols === "id") {
                return Promise.resolve({ data: null, error: null });
              }
              return Promise.resolve({
                data: {
                  id: "target-uuid",
                  nama: "Budi",
                  nip: storedNip,
                  email: `${storedNip}@basarnas.ac.id`,
                  role: "OPERATOR_LAPANGAN",
                  aktif: true,
                },
                error: null,
              });
            });
            return chain;
          }),
          update: jest.fn((payload: Record<string, unknown>) => {
            if (typeof payload.nip === "string") {
              storedNip = payload.nip;
            }
            return chain;
          }),
          eq: jest.fn(() => chain),
          neq: jest.fn(() => chain),
          maybeSingle: jest.fn(),
          single: jest.fn(() =>
            Promise.resolve({
              data: {
                id: "target-uuid",
                nama: "Budi",
                nip: storedNip,
                email: "198208042009121003@basarnas.ac.id",
                role: "OPERATOR_LAPANGAN",
                aktif: true,
                password_changed: true,
              },
              error: null,
            })
          ),
        };
        return chain;
      }),
      auth: {
        admin: {
          getUserById: getUserByIdMock,
          updateUserById: authUpdateMock,
        },
      },
    };

    (createClient as jest.Mock).mockReturnValue(adminMock);

    const req = new NextRequest("http://localhost:3000/api/pengguna/target-uuid", {
      method: "PUT",
      body: JSON.stringify({ nip: "198208042009129999" }),
      headers: { "Content-Type": "application/json" },
    });

    const res = await adminUpdateUser(req, {
      params: Promise.resolve({ id: "target-uuid" }),
    });

    expect(res.status).toBe(200);
    expect(authUpdateMock).toHaveBeenCalledWith(
      "target-uuid",
      expect.objectContaining({
        email: "198208042009129999@basarnas.ac.id",
      })
    );
  });
});

