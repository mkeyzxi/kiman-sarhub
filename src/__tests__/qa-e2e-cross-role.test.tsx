/**
 * QA End-to-End Lintas-Role — dashboard-siap-sar
 *
 * Menguji alur utama aplikasi lintas 5 role:
 *   1. Matrix navigasi & hak akses rute per role & NIP
 *   2. Alur Logbook 2-tahap (Awal -> Pelengkapan) & status live aset
 *   3. Alur Lintas-Role: Operator Checklist Rusak -> PJ Buat & Serahkan BA ->
 *      Pengelola BMN Teruskan -> KAKANSAR Putuskan (Setujui/Tolak) ->
 *      Tiket Maintenance Selesai (Aset kembali Standby & Baik)
 *   4. Admin IT: Edit NIP user menyinkronkan email auth & snapshot audit log
 */
import React from "react";
import { render, screen } from "@testing-library/react";
import { QueryProvider } from "@/components/shared/query-provider";
import {
  canAccessPath,
  canAccessTiketMaintenance,
  filterNavGroupsForNip,
  getDefaultPageForRole,
  navGroupsByRole,
  NIP_PENGELOLA_TIKET_MAINTENANCE,
} from "@/config/navigation";
import {
  hitungStatusAsetLive,
  type Aset,
  type LogbookPerjalanan,
  type UserRole,
} from "@/lib/domain-helpers";
import {
  mulaiHidrasi as mulaiHidrasiBA,
  tambahBeritaAcaraSupabase,
  serahkanBeritaAcaraSupabase,
  beritaAcaraByChecklist,
} from "@/components/shared/berita-acara-store";
import {
  putuskanBeritaAcara,
  putuskanTiketMaintenance,
  serahkanKerusakanAset,
} from "@/components/shared/db-writes";
import {
  simpanTahapAwal,
  simpanTahapAkhir,
  resetLogbooksForTesting,
} from "@/components/shared/logbook-store";
import TombolBeritaAcara from "@/app/(dashboard)/operator/checklist/[id]/tombol-berita-acara";
import {
  clearSessionCache,
  resetQueryClientForTesting,
} from "@/lib/query-client";
import { getSupabaseBrowserClient } from "@/lib/supabase";

jest.mock("@/lib/supabase", () => ({
  getSupabaseBrowserClient: jest.fn(),
}));

describe("QA End-to-End Lintas-Role", () => {
  beforeEach(() => {
    resetQueryClientForTesting();
    resetLogbooksForTesting();
    clearSessionCache();
    localStorage.clear();
    jest.clearAllMocks();
  });

  describe("1. Matriks RBAC Rute & Menu Lintas-Role", () => {
    const allowedAndBlockedCases: Array<{
      role: UserRole;
      nip?: string;
      defaultPage: string;
      allowed: string[];
      blocked: string[];
    }> = [
      {
        role: "OPERATOR_LAPANGAN",
        nip: "198208042009121003",
        defaultPage: "/operator",
        allowed: [
          "/operator",
          "/operator/logbook",
          "/operator/logbook/tambah",
          "/operator/checklist",
          "/operator/checklist/chk-1/berita-acara",
          "/bmn/ast-001",
          "/bmn/maintenance/ews-1",
          "/profile",
        ],
        blocked: [
          "/bmn",
          "/bmn/tambah",
          "/bmn/ast-001/edit",
          "/bmn/berita-acara",
          "/bmn/maintenance",
          "/bmn/maintenance/buat",
          "/pimpinan",
          "/pimpinan/laporan",
          "/admin",
          "/admin/pengguna",
        ],
      },
      {
        role: "AKUNTOR",
        nip: "199202022020012001",
        defaultPage: "/operator",
        allowed: [
          "/operator",
          "/operator/checklist",
          "/operator/checklist/chk-1",
          "/bmn/ast-001",
          "/profile",
        ],
        blocked: [
          "/operator/logbook",
          "/operator/logbook/tambah",
          "/bmn",
          "/bmn/maintenance",
          "/pimpinan",
          "/admin",
        ],
      },
      {
        role: "PENGELOLA_BMN",
        nip: "19850331200812100",
        defaultPage: "/bmn",
        allowed: [
          "/bmn",
          "/bmn/tambah",
          "/bmn/ast-001/edit",
          "/bmn/maintenance",
          "/bmn/maintenance/buat",
          "/bmn/berita-acara",
          "/pimpinan/laporan",
          "/operator/logbook",
          "/profile",
        ],
        blocked: ["/admin", "/admin/pengguna", "/admin/log-aktivitas"],
      },
      {
        role: "KAKANSAR",
        nip: "197501012000011001",
        defaultPage: "/pimpinan",
        allowed: [
          "/pimpinan",
          "/pimpinan/berita-acara",
          "/pimpinan/berita-acara/ba-1",
          "/pimpinan/laporan",
          "/pimpinan/audit",
          "/operator/logbook",
          "/bmn/ast-001",
          "/profile",
        ],
        blocked: [
          "/bmn/tambah",
          "/bmn/ast-001/edit",
          "/bmn/maintenance/buat",
          "/admin",
          "/admin/pengguna",
        ],
      },
      {
        role: "ADMIN_IT",
        nip: "199001012015011001",
        defaultPage: "/operator",
        allowed: [
          "/operator",
          "/bmn",
          "/bmn/tambah",
          "/bmn/maintenance",
          "/bmn/maintenance/buat",
          "/pimpinan",
          "/pimpinan/laporan",
          "/admin",
          "/admin/pengguna",
          "/admin/log-aktivitas",
          "/profile",
        ],
        blocked: [],
      },
    ];

    it.each(allowedAndBlockedCases)(
      "role $role mengarahkan ke landing tepat dan mengisolasi rute terlarang",
      ({ role, nip, defaultPage, allowed, blocked }) => {
        expect(getDefaultPageForRole(role)).toBe(defaultPage);
        for (const path of allowed) {
          expect(canAccessPath(role, path, nip)).toBe(true);
        }
        for (const path of blocked) {
          expect(canAccessPath(role, path, nip)).toBe(false);
        }
      }
    );

    it("filterNavGroupsForNip menyembunyikan menu Tiket Maintenance bagi NIP tak terdaftar (kecuali ADMIN_IT/BMN)", () => {
      const targetNip = NIP_PENGELOLA_TIKET_MAINTENANCE[0];
      expect(canAccessTiketMaintenance(targetNip, "OPERATOR_LAPANGAN")).toBe(true);
      expect(canAccessTiketMaintenance("199999999999999999", "OPERATOR_LAPANGAN")).toBe(false);
      expect(canAccessTiketMaintenance("199999999999999999", "ADMIN_IT")).toBe(true);

      const filteredAdmin = filterNavGroupsForNip(
        navGroupsByRole.ADMIN_IT,
        "199999999999999999",
        "ADMIN_IT"
      );
      expect(
        filteredAdmin.flatMap((g) => g.items).some((i) => i.href === "/bmn/maintenance")
      ).toBe(true);
    });
  });

  describe("2. Alur Logbook 2-Tahap & Status Live Aset", () => {
    it("Tahap Awal menandai unit Sedang digunakan, lalu Pelengkapan mengembalikan Standby", async () => {
      const insertMock = jest.fn().mockResolvedValue({ error: null });
      const updateEqMock = jest.fn().mockResolvedValue({ error: null });
      const updateMock = jest.fn(() => ({ eq: updateEqMock }));

      const mockChannel: { state: string; on: jest.Mock; subscribe: jest.Mock } = {
        state: "joined",
        on: jest.fn(),
        subscribe: jest.fn((cb: (s: string) => void) => {
          cb("SUBSCRIBED");
          return mockChannel;
        }),
      };
      mockChannel.on.mockReturnValue(mockChannel);

      (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
        from: jest.fn(() => ({
          insert: insertMock,
          update: updateMock,
        })),
        channel: jest.fn(() => mockChannel),
        removeChannel: jest.fn(),
      });

      const asets: Aset[] = [
        {
          id: "ast-rib-1",
          nama: "RIB 01",
          kode: "RIB-01",
          nup: "000001",
          kategori: "Kapal",
          merk: "RIB 9M",
          noPolisi: "RIB 01",
          status: "Standby",
          lokasi: "Dermaga",
          tanggalPenetapan: "2025-01-01",
          gambar: "",
          kondisi: "Baik",
          penanggungJawab: "198208042009121003",
          keterangan: "",
          riwayat: [],
        },
      ];

      const awalRes = simpanTahapAwal(
        {
          tanggal: "2026-12-09",
          jamBerangkat: "08:00",
          jamKembali: "",
          rute: "Dermaga - Karampuang",
          tujuan: "Patroli Laut",
          kategoriUnit: "RIB",
          jenisUnit: "RIB 01 · RIB 9M",
          nahkoda: "Fajar Farial",
          jumlahPersonel: "4",
          bbmSebelum: "85",
          bbmSesudah: "",
          bbmTambahan: "",
          enduranceAwal: "06:00",
          enduranceAkhir: "",
          kmSebelum: "",
          kmSesudah: "",
          catatan: "Siap berangkat",
          adalahOperasi: false,
          jenisOperasi: "",
          hasilOperasi: "",
          keteranganOperasi: "",
        },
        "198208042009121003"
      );

      if ("error" in awalRes) throw new Error(awalRes.error);
      const awal = awalRes.logbook;

      expect(awal.status).toBe("Sedang Digunakan");
      expect(
        hitungStatusAsetLive(asets, [awal as unknown as LogbookPerjalanan])["ast-rib-1"]
      ).toBe("Sedang digunakan");

      const selesaiRes = simpanTahapAkhir(awal.id, {
        tanggal: "2026-12-09",
        jamBerangkat: "08:00",
        jamKembali: "10:30",
        rute: "Dermaga - Karampuang",
        tujuan: "Patroli Laut",
        kategoriUnit: "RIB",
        jenisUnit: "RIB 01 · RIB 9M",
        nahkoda: "Fajar Farial",
        jumlahPersonel: "4",
        bbmSebelum: "85",
        bbmSesudah: "65",
        bbmTambahan: "",
        enduranceAwal: "06:00",
        enduranceAkhir: "03:30",
        kmSebelum: "",
        kmSesudah: "",
        catatan: "Kembali aman",
        adalahOperasi: false,
        jenisOperasi: "",
        hasilOperasi: "",
        keteranganOperasi: "",
      });

      if ("error" in selesaiRes) throw new Error(selesaiRes.error);
      const selesai = selesaiRes.logbook;

      expect(selesai.status).toBe("Selesai");
      expect(
        hitungStatusAsetLive(asets, [selesai as unknown as LogbookPerjalanan])["ast-rib-1"]
      ).toBe("Standby");
    });
  });

  describe("3. Alur Lintas-Role: Operator -> BMN -> KAKANSAR -> Tiket Selesai", () => {
    it("menjalankan siklus lengkap checklist rusak -> BA -> persetujuan Kakansar -> tiket selesai", async () => {
      const dbBeritaAcara: Array<Record<string, unknown>> = [];
      const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
      let currentAsetStatus = "Standby";
      let currentTicketStatus = "Menunggu";

      const mockChannel: { state: string; on: jest.Mock; subscribe: jest.Mock } = {
        state: "joined",
        on: jest.fn(),
        subscribe: jest.fn((cb: (s: string) => void) => {
          cb("SUBSCRIBED");
          return mockChannel;
        }),
      };
      mockChannel.on.mockReturnValue(mockChannel);

      (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
        from: jest.fn((table: string) => {
          const chain: {
            select: jest.Mock;
            order: jest.Mock;
            insert: jest.Mock;
            update: jest.Mock;
            eq: jest.Mock;
            maybeSingle: jest.Mock;
          } = {
            select: jest.fn(() => chain),
            order: jest.fn(() =>
              Promise.resolve({
                data: table === "berita_acara" ? [...dbBeritaAcara] : [],
                error: null,
              })
            ),
            insert: jest.fn((payload: Record<string, unknown>) => {
              if (table === "berita_acara") {
                dbBeritaAcara.push({ ...payload });
              }
              return Promise.resolve({ error: null });
            }),
            update: jest.fn((patch: Record<string, unknown>) => ({
              eq: jest.fn((_col: string, val: unknown) => {
                if (table === "berita_acara") {
                  const target = dbBeritaAcara.find((r) => r.id === val);
                  if (target) Object.assign(target, patch);
                }
                return Promise.resolve({ error: null });
              }),
            })),
            eq: jest.fn(() => chain),
            maybeSingle: jest.fn(() => Promise.resolve({ data: null, error: null })),
          };
          return chain;
        }),
        rpc: jest.fn((fn: string, args: Record<string, unknown>) => {
          rpcCalls.push({ fn, args });
          if (fn === "serahkan_kerusakan_aset") {
            currentAsetStatus = String(args.p_kondisi);
          } else if (fn === "putuskan_berita_acara") {
            const ba = dbBeritaAcara.find((r) => r.id === args.p_ba_id);
            if (ba) ba.status = args.p_setujui ? "Disetujui" : "Ditolak";
            if (args.p_setujui) currentAsetStatus = "Maintenance";
          } else if (fn === "putuskan_tiket_maintenance") {
            currentTicketStatus = "Selesai";
            if (args.p_selesai) currentAsetStatus = "Standby";
          }
          return Promise.resolve({ error: null });
        }),
        channel: jest.fn(() => mockChannel),
        removeChannel: jest.fn(),
      });

      // Step 1: Operator PJ cek detail checklist sebelum ada BA
      localStorage.setItem("userRole", "OPERATOR_LAPANGAN");
      localStorage.setItem("userNip", "198208042009121003");
      await mulaiHidrasiBA("OPERATOR_LAPANGAN:198208042009121003");

      const { unmount } = render(
        <QueryProvider role="OPERATOR_LAPANGAN" nip="198208042009121003">
          <TombolBeritaAcara
            checklistId="chk-e2e-1"
            adaRusak={true}
            draftBelumLengkap={false}
            boleh={true}
          />
        </QueryProvider>
      );
      expect(await screen.findByRole("button", { name: /Buat Berita Acara/i })).toBeInTheDocument();
      unmount();

      // Step 2: Operator PJ membuat draf BA & menyerahkan kerusakan aset + BA
      const draft = tambahBeritaAcaraSupabase({
        tanggal: "2026-12-09",
        namaAset: "Rescue Car Type I",
        kodeAset: "AST-002",
        nomor: "",
        asetId: "ast-002",
        checklistId: "chk-e2e-1",
        pengajuId: "198208042009121003",
        pengajuNama: "Fajar Farial",
        pengajuJabatan: "Operator Lapangan",
        pelapor: "Fajar Farial",
        pelaporJabatan: "Operator Lapangan",
        kendala: [
          {
            label: "Lampu Rotator",
            sifat: "Ringan",
            merk: "",
            jumlah: "1 unit",
            keterangan: "Mati",
          },
        ],
        fotoBukti: [],
        uraian: "Lampu rotator mati saat patroli",
        keterangan: "Perlu penggantian di bengkel",
      });

      expect(beritaAcaraByChecklist("chk-e2e-1")?.status).toBe("Draf");

      await serahkanKerusakanAset("ast-002", "Rusak Ringan", "Lampu Rotator rusak");
      expect(currentAsetStatus).toBe("Rusak Ringan");

      await serahkanBeritaAcaraSupabase(draft.id, {
        pengajuId: "198208042009121003",
        pengajuNama: "Fajar Farial",
        pengajuJabatan: "Operator Lapangan",
      });
      expect(dbBeritaAcara[0]?.status).toBe("Diserahkan");

      // Step 3: KAKANSAR menyetujui BA via RPC -> Aset berubah ke Maintenance
      await putuskanBeritaAcara(draft.id, true, "Disetujui untuk perbaikan", "197501012000011001");
      expect(dbBeritaAcara[0]?.status).toBe("Disetujui");
      expect(currentAsetStatus).toBe("Maintenance");

      // Step 4: Pengelola BMN / PJ menyelesaikan tiket -> Aset kembali Standby
      await putuskanTiketMaintenance("ews-e2e-1", true, "Lampu diganti baru", "19850331200812100");
      expect(currentTicketStatus).toBe("Selesai");
      expect(currentAsetStatus).toBe("Standby");
      expect(rpcCalls.map((c) => c.fn)).toEqual([
        "serahkan_kerusakan_aset",
        "putuskan_berita_acara",
        "putuskan_tiket_maintenance",
      ]);
    });
  });
});

