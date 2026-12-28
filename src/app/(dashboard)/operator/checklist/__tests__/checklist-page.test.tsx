import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { QueryProvider } from "@/components/shared/query-provider";
import { resetQueryClientForTesting } from "@/lib/query-client";

// ─── Mocks ──────────────────────────────────────────────────────────────────

jest.mock("@/lib/supabase", () => ({
  getSupabaseBrowserClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        order: jest.fn().mockReturnValue(
          Promise.resolve({
            data: [],
            error: null,
          })
        ),
        eq: jest.fn().mockReturnValue(
          Promise.resolve({
            data: [],
            error: null,
          })
        ),
      })),
    })),
    channel: jest.fn(() => ({
      on: jest.fn().mockReturnValue({ subscribe: jest.fn(() => ({ state: "joined" })) }),
    })),
    removeChannel: jest.fn(),
    auth: {
      getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: jest.fn().mockReturnValue({
        data: { subscription: { unsubscribe: jest.fn() } },
      }),
    },
  })),
}));

const PJ_USER = {
  id: "usr-pj",
  nip: "199203222012011001",
  nama: "Ardiansyah",
  email: "ardiansyah@basarnas.ac.id",
  role: "OPERATOR_LAPANGAN",
};

const NON_PJ_USER = {
  id: "usr-nonpj",
  nip: "199901012020010001",
  nama: "Operator Umum",
  email: "operator@basarnas.ac.id",
  role: "OPERATOR_LAPANGAN",
};

let currentSession = PJ_USER;

jest.mock("@/components/shared/use-session", () => ({
  useSesiUser: () => currentSession,
}));

const ASET_LIST = [
  {
    id: "aset-001",
    kode: "AST-001",
    nama: "Rescue Car Type I",
    status: "Standby",
    kondisi: "Baik",
    penanggungJawab: "199203222012011001",
  },
  {
    id: "aset-002",
    kode: "AST-002",
    nama: "RIB 30",
    status: "Rusak Ringan",
    kondisi: "Rusak Ringan",
    penanggungJawab: "199203232012011002",
  },
];

const KARTU_PJ_DATA = [
  {
    nip: "199203222012011001",
    nama: "Ardiansyah",
    aset: {
      id: "aset-001",
      kode: "AST-001",
      nama: "Rescue Car Type I",
      status: "Standby",
    },
    tahap: 0,
    labelTahap: "Menunggu laporan",
    warnaTahap: "slate",
    tiket: undefined,
    perbaikanSelesai: false,
  },
  {
    nip: "199203232012011002",
    nama: "Budi",
    aset: {
      id: "aset-002",
      kode: "AST-002",
      nama: "RIB 30",
      status: "Rusak Ringan",
    },
    tahap: 3,
    labelTahap: "Perbaikan dikerjakan",
    warnaTahap: "amber",
    tiket: {
      id: "T-001",
      judul: "Ganti oli mesin RIB 30",
      status: "Diproses",
    },
    perbaikanSelesai: false,
  },
];

const CHECKLIST_LIST = [
  {
    id: "chk-001",
    tanggal: "2026-12-01",
    unit: "Rescue Car Type I",
    jenisUnit: "Mobil",
    pemeriksa: "Ardiansyah",
    pemeriksaId: "199203222012011001",
    asetId: "aset-001",
    status: "Lengkap",
    itemChecked: 24,
    itemTotal: 24,
    items: [],
    catatan: "Semua baik",
  },
  {
    id: "chk-002",
    tanggal: "2026-12-01",
    unit: "RIB 30",
    jenisUnit: "Perahu",
    pemeriksa: "Budi",
    pemeriksaId: "199203232012011002",
    asetId: "aset-002",
    status: "Belum Lengkap",
    itemChecked: 20,
    itemTotal: 24,
    items: [],
    catatan: "Menunggu pengecekan",
  },
  {
    id: "chk-003",
    tanggal: "2026-12-02",
    unit: "Kapal SAR",
    jenisUnit: "Kapal",
    pemeriksa: "Hasril",
    pemeriksaId: "199203242012011003",
    status: "Lengkap",
    itemChecked: 30,
    itemTotal: 30,
    items: [],
    catatan: "Kapal siap operasional",
  },
];

jest.mock("@/components/shared/use-supabase-data", () => ({
  useAsets: jest.fn(() => ({
    data: ASET_LIST,
    loading: false,
    error: null,
    refetch: jest.fn(),
  })),
  useKartuPenanggungJawab: jest.fn(() => ({
    data: KARTU_PJ_DATA,
    loading: false,
    error: null,
    refetch: jest.fn(),
    refetchKartu: jest.fn(),
  })),
  labelTahap: {
    0: "Menunggu laporan",
    1: "Menunggu nomor surat BMN",
    2: "Menunggu keputusan KAKANSAR",
    3: "Perbaikan dikerjakan",
    4: "Perbaikan selesai",
  },
}));

jest.mock("@/components/shared/checklist-store", () => ({
  useChecklistsCombined: jest.fn(() => ({
    data: CHECKLIST_LIST,
    loading: false,
    error: null,
    refetch: jest.fn(),
  })),
  hapusChecklist: jest.fn(),
}));

jest.mock("@/components/shared/berita-acara-store", () => ({
  beritaAcaraByChecklist: jest.fn(() => null),
  useBeritaAcara: jest.fn(() => ({
    data: [],
    loading: false,
    error: null,
    refetch: jest.fn(),
  })),
}));

jest.mock("@/components/shared/skeletons/operator-checklist", () => ({
  ChecklistPageSkeleton: () => <div>Checking...</div>,
}));

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: jest.fn(),
  }),
}));

jest.mock("next/link", () => {
  const MockLink = ({
    children,
    href,
    ...props
  }: React.PropsWithChildren<{ href: string }>) => (
    <a href={href} data-testid="mock-link" {...props}>
      {children}
    </a>
  );
  return { __esModule: true, default: MockLink };
});

import ChecklistPerawatanPage from "../page";

// ─── Test Cases ─────────────────────────────────────────────────────────────

describe("ChecklistPerawatanPage - Mode Toggle", () => {
  beforeEach(() => {
    resetQueryClientForTesting();
    localStorage.clear();
    jest.clearAllMocks();
    currentSession = PJ_USER;
  });

  afterEach(() => {
    cleanup();
  });

  function renderPage() {
    return render(
      <QueryProvider>
        <ChecklistPerawatanPage />
      </QueryProvider>,
    );
  }

  test("Skenario 1: User PJ default melihat mode 'Fokus PJ Saya' (hanya kartu & checklist aset PJ-nya)", async () => {
    renderPage();

    // User PJ (ses.nip = 199203222012011001, aset-001 penanggungJawab sama)
    // Default mode seharusnya "pj" → "Fokus PJ Saya" aktif
    await waitFor(() => {
      const fokusPJBtn = screen.getByRole("button", { name: /Fokus PJ Saya/i });
      expect(fokusPJBtn).toHaveAttribute("aria-pressed", "true");
    });

    const lihatSemuaBtn = screen.getByRole("button", { name: /Lihat Semua/i });
    expect(lihatSemuaBtn).toHaveAttribute("aria-pressed", "false");

    // Kartu monitor: hanya milik user (1 card - Ardiansyah)
    await waitFor(() => {
      expect(
        screen.getByText(/1 alur milik Anda terpantau/i)
      ).toBeInTheDocument();
    });

    // Statistik hanya dari checklist PJ user:
    // - Total: 1 (chk-001 milik user via aset PJ)
    // - Lengkap: 1, Belum Lengkap: 0, Perlu Tindakan: 0
    await waitFor(() => {
      const statButtons = screen.getAllByRole("button");
      const totalBtn = statButtons.find(
        (btn) => btn.textContent?.includes("Total Checklist")
      );
      expect(totalBtn?.textContent).toContain("1");
    });

    // Tabel + kartu monitor menampilkan Rescue Car, tapi RIB 30 & Kapal SAR tidak
    await waitFor(() => {
      // "Rescue Car Type I" muncul di kartu PJ + tabel (multiple matches OK)
      expect(
        screen.getAllByText(/Rescue Car Type I/i).length
      ).toBeGreaterThanOrEqual(1);
      // RIB 30 dan Kapal SAR tidak seharusnya tampil di mode "pj"
      expect(
        screen.queryByText(/RIB 30/i)
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText(/Kapal SAR/i)
      ).not.toBeInTheDocument();
    });
  });

  test("Skenario 2: User PJ klik 'Lihat Semua' → seluruh carduPJ.data, checklist & statCard terupdate lengkap", async () => {
    renderPage();

    // Awalnya di mode "pj"
    await waitFor(() => {
      const fokusPJ = screen.getByRole("button", { name: /Fokus PJ Saya/i });
      expect(fokusPJ).toHaveAttribute("aria-pressed", "true");
    });

    // Klik "Lihat Semua"
    const lihatSemuaBtn = screen.getByRole("button", { name: /Lihat Semua/i });
    fireEvent.click(lihatSemuaBtn);

    // Mode berubah ke "semua"
    await waitFor(() => {
      const lihatSemua = screen.getByRole("button", { name: /Lihat Semua/i });
      expect(lihatSemua).toHaveAttribute("aria-pressed", "true");

      const fokusPJ = screen.getByRole("button", { name: /Fokus PJ Saya/i });
      expect(fokusPJ).toHaveAttribute("aria-pressed", "false");
    });

    // Kartu monitor: seluruh carduPJ.data (2 cards)
    await waitFor(() => {
      expect(
        screen.getByText(/2 total alur terpantau/i)
      ).toBeInTheDocument();
      // Kedua kartu PJ harus muncul (nama bisa multi-match, pakai queryAll)
      expect(screen.queryAllByText(/Ardiansyah/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryAllByText(/Budi/i).length).toBeGreaterThanOrEqual(1);
    });

    // Statistik dari seluruh checklist (3 items)
    await waitFor(() => {
      const totalBtn = screen.getByRole("button", {
        name: /Total Checklist/i,
      });
      expect(totalBtn.textContent).toContain("3");
    });

    // Tabel menampilkan semua checklist (multi-match OK)
    await waitFor(() => {
      expect(screen.queryAllByText(/Rescue Car Type I/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryAllByText(/RIB 30/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryAllByText(/Kapal SAR/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  test("Skenario 3: Hak aksi edit/hapus tetap menjaga otorisasi meski di mode 'Lihat Semua'", async () => {
    renderPage();

    // Klik "Lihat Semua"
    const lihatSemuaBtn = await screen.findByRole("button", {
      name: /Lihat Semua/i,
    });
    fireEvent.click(lihatSemuaBtn);

    await waitFor(() => {
      const lihatSemua = screen.getByRole("button", { name: /Lihat Semua/i });
      expect(lihatSemua).toHaveAttribute("aria-pressed", "true");
    });

    // Tunggu semua data termuat (multi-match OK)
    await waitFor(() => {
      const rib30 = screen.queryAllByText(/RIB 30/i);
      expect(rib30.length).toBeGreaterThanOrEqual(1);
    });

    // User login adalah Ardiansyah (nip: 199203222012011001, role: OPERATOR_LAPANGAN)
    // - chk-001 (Rescue Car): pemilik (pemeriksaId = user nip) → BISA edit
    // - chk-002 (RIB 30): milik Budi, user bukan PJ aset-002 → TIDAK BISA edit
    // - chk-003 (Kapal SAR): milik Hasril, user bukan PJ → TIDAK BISA edit
    // - Hapus: hanya untuk ADMIN_IT → tidak ada tombol hapus untuk OPERATOR_LAPANGAN

    const allEditButtons = screen.queryAllByRole("button", {
      name: /Edit checklist/i,
    });

    // Hanya 1 tombol edit: untuk Rescue Car (milik user)
    expect(allEditButtons.length).toBe(1);
    expect(allEditButtons[0]).toHaveAttribute(
      "title",
      "Edit checklist Rescue Car Type I"
    );

    // Tidak ada tombol hapus (user bukan ADMIN_IT)
    const hapusButtons = screen.queryAllByRole("button", {
      name: /Hapus checklist/i,
    });
    expect(hapusButtons.length).toBe(0);
  });

  test("Skenario 4: User PJ bisa kembali dari 'Lihat Semua' ke 'Fokus PJ Saya' dengan sinkron", async () => {
    renderPage();

    const lihatSemuaBtn = await screen.findByRole("button", {
      name: /Lihat Semua/i,
    });
    fireEvent.click(lihatSemuaBtn);

    await waitFor(() => {
      expect(screen.getByText(/2 total alur terpantau/i)).toBeInTheDocument();
      expect(screen.queryAllByText(/RIB 30/i).length).toBeGreaterThanOrEqual(1);
    });

    const fokusPJBtn = screen.getByRole("button", { name: /Fokus PJ Saya/i });
    fireEvent.click(fokusPJBtn);

    await waitFor(() => {
      expect(fokusPJBtn).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByText(/1 alur milik Anda terpantau/i)).toBeInTheDocument();
      expect(screen.queryByText(/RIB 30/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Kapal SAR/i)).not.toBeInTheDocument();
    });
  });

  test("Skenario 5: Operator lapangan tanpa PJ otomatis menampilkan semua kendaraan & semua kartu monitor tanpa tombol toggle duplikat", async () => {
    currentSession = NON_PJ_USER;
    jest.clearAllMocks();
    cleanup();
    resetQueryClientForTesting();
    localStorage.clear();

    renderPage();

    // User bukan PJ → toggle Fokus PJ Saya / Lihat Lengkap / Lihat Semua tidak ditampilkan
    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /Fokus PJ Saya/i })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: /Lihat Lengkap/i })
      ).not.toBeInTheDocument();
    });

    // Otomatis menampilkan seluruh data layaknya operator lapangan tanpa PJ
    await waitFor(() => {
      expect(screen.getByText(/2 total alur terpantau/i)).toBeInTheDocument();
      const totalBtn = screen.getByRole("button", {
        name: /Total Checklist/i,
      });
      expect(totalBtn.textContent).toContain("3");
      expect(screen.queryAllByText(/Rescue Car Type I/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryAllByText(/RIB 30/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.queryAllByText(/Kapal SAR/i).length).toBeGreaterThanOrEqual(1);
    });
  });
});
