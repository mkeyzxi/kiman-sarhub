import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryProvider } from "@/components/shared/query-provider";
import { resetQueryClientForTesting } from "@/lib/query-client";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { simpanTahapAwal } from "@/components/shared/logbook-store";
import TambahLogbookPage from "../page";

const mockPush = jest.fn();
let mockSearchParamUnit: string | null = null;

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
  useSearchParams: () => ({
    get: (key: string) => (key === "unit" ? mockSearchParamUnit : null),
  }),
}));

jest.mock("@/lib/supabase", () => ({
  getSupabaseBrowserClient: jest.fn(),
}));

jest.mock("@/components/shared/logbook-store", () => ({
  simpanTahapAwal: jest.fn(() => ({ id: "lb-new-1" })),
}));

interface MockChannel {
  state: string;
  on: jest.Mock;
  subscribe: jest.Mock;
}

interface MockQueryChain extends PromiseLike<{ data: unknown; error: null; count: number }> {
  select: jest.Mock;
  neq: jest.Mock;
  eq: jest.Mock;
  order: jest.Mock;
  limit: jest.Mock;
  maybeSingle: jest.Mock;
}

function makeChain(data: unknown, single = false): MockQueryChain {
  const resolved = {
    data,
    error: null,
    count: Array.isArray(data) ? data.length : data ? 1 : 0,
  };
  const chain: MockQueryChain = {
    select: jest.fn(),
    neq: jest.fn(),
    eq: jest.fn(),
    order: jest.fn(),
    limit: jest.fn(),
    maybeSingle: jest.fn(() =>
      Promise.resolve({ data: single ? data : null, error: null })
    ),
    then: (onFulfilled, onRejected) =>
      Promise.resolve(resolved).then(onFulfilled, onRejected),
  };
  chain.select.mockReturnValue(chain);
  chain.neq.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.order.mockReturnValue(chain);
  chain.limit.mockReturnValue(chain);
  return chain;
}

function mockSupabaseData(asetRows: Array<Record<string, unknown>>) {
  const mockChannel: MockChannel = {
    state: "joined",
    on: jest.fn(),
    subscribe: jest.fn(),
  };
  mockChannel.on.mockReturnValue(mockChannel);
  mockChannel.subscribe.mockImplementation((cb: (s: string) => void) => {
    cb("SUBSCRIBED");
    return mockChannel;
  });

  (getSupabaseBrowserClient as jest.Mock).mockReturnValue({
    from: jest.fn((table: string) => {
      if (table === "asets") return makeChain(asetRows);
      if (table === "users") {
        return makeChain(
          {
            id: "usr-1",
            nip: "198208042009121003",
            nama: "Budi Santoso",
            role: "OPERATOR_LAPANGAN",
          },
          true
        );
      }
      return makeChain([]);
    }),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn(),
  });
}

const SAMPLE_ASETS = [
  {
    id: "aset-rib-1",
    kode: "RIB-01",
    nup: "1",
    nama: "RIB 01 - 9 M",
    nama_referensi: "RIB 01 - 9 M",
    kategori: "Kapal",
    merk: "Basarnas",
    kondisi: "Baik",
    penanggung_jawab: "198208042009121003",
    lokasi: "Dermaga Mamuju",
    no_polisi: null,
  },
];

describe("TambahLogbookPage", () => {
  beforeEach(() => {
    resetQueryClientForTesting();
    localStorage.clear();
    localStorage.setItem("userRole", "OPERATOR_LAPANGAN");
    localStorage.setItem("userNip", "198208042009121003");
    localStorage.setItem("userNama", "Budi Santoso");
    mockPush.mockReset();
    mockSearchParamUnit = null;
    (simpanTahapAwal as jest.Mock).mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("mengisi jam berangkat default ke jam saat ini (HH:MM) dan tetap bisa dikosongkan manual", async () => {
    jest.spyOn(Date.prototype, "getHours").mockReturnValue(9);
    jest.spyOn(Date.prototype, "getMinutes").mockReturnValue(7);
    mockSupabaseData(SAMPLE_ASETS);

    render(
      <QueryProvider>
        <TambahLogbookPage />
      </QueryProvider>
    );

    const jamInput = (await screen.findByLabelText(
      /Jam Berangkat/i
    )) as HTMLInputElement;

    await waitFor(() => {
      expect(jamInput.value).toBe("09:07");
    });

    // Operator tetap bisa mengosongkan jam berangkat sesuai catatan hint.
    fireEvent.change(jamInput, { target: { value: "" } });
    expect(jamInput.value).toBe("");
  });

  it("menggunakan layout responsif laptop tanpa mengubah fitur pengisian & simpan tahap awal", async () => {
    jest.spyOn(Date.prototype, "getHours").mockReturnValue(14);
    jest.spyOn(Date.prototype, "getMinutes").mockReturnValue(35);
    mockSupabaseData(SAMPLE_ASETS);

    const { container } = render(
      <QueryProvider>
        <TambahLogbookPage />
      </QueryProvider>
    );

    const jamInput = (await screen.findByLabelText(
      /Jam Berangkat/i
    )) as HTMLInputElement;
    await waitFor(() => {
      expect(jamInput.value).toBe("14:35");
    });

    // Container responsif lebar penuh hingga max-w-6xl dan grid 2 kolom di laptop (lg:)
    expect(container.querySelector(".max-w-6xl")).not.toBeNull();
    expect(container.querySelector(".lg\\:grid-cols-2")).not.toBeNull();

    fireEvent.change(screen.getByLabelText(/Rute/i), {
      target: { value: "Dermaga Mamuju - Pulau Karampuang" },
    });
    fireEvent.change(screen.getByLabelText(/Tujuan Kegiatan/i), {
      target: { value: "Patroli SAR rutin" },
    });
    fireEvent.change(screen.getByLabelText(/Jenis Unit/i), {
      target: { value: "RIB-01" },
    });
    fireEvent.change(screen.getByLabelText(/BBM Sebelum/i), {
      target: { value: "85" },
    });
    fireEvent.change(screen.getByLabelText(/Endurance Awal/i), {
      target: { value: "80:00" },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Simpan Data Awal/i })
    );

    await waitFor(() => {
      expect(simpanTahapAwal).toHaveBeenCalledWith(
        expect.objectContaining({
          jamBerangkat: "14:35",
          rute: "Dermaga Mamuju - Pulau Karampuang",
          tujuan: "Patroli SAR rutin",
          jenisUnit: "RIB 01 - 9 M",
          bbmSebelum: "85",
          enduranceAwal: "80:00",
        }),
        "198208042009121003"
      );
      expect(mockPush).toHaveBeenCalledWith("/operator/logbook");
    });
  });

  it("tetap menjaga default jam berangkat saat auto-fill QR ?unit=", async () => {
    jest.spyOn(Date.prototype, "getHours").mockReturnValue(8);
    jest.spyOn(Date.prototype, "getMinutes").mockReturnValue(20);
    mockSearchParamUnit = "RIB-01";
    mockSupabaseData(SAMPLE_ASETS);

    render(
      <QueryProvider>
        <TambahLogbookPage />
      </QueryProvider>
    );

    const jamInput = (await screen.findByLabelText(
      /Jam Berangkat/i
    )) as HTMLInputElement;
    const unitSelect = screen.getByLabelText(/Jenis Unit/i) as HTMLSelectElement;

    await waitFor(() => {
      expect(unitSelect.value).toBe("RIB-01");
      expect(jamInput.value).toBe("08:20");
    });
  });
});
