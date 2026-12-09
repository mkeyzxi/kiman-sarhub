import React from "react";
import { render, screen, waitFor, act } from "@testing-library/react";
import { QueryProvider } from "@/components/shared/query-provider";
import {
  useEwsTickets,
  useAsets,
} from "@/components/shared/use-supabase-data";
import {
  useTicketsCombined,
  tambahTiketSupabase,
} from "@/components/shared/ticket-store";
import {
  clearSessionCache,
  invalidateTables,
  resetQueryClientForTesting,
} from "@/lib/query-client";
import { getSupabaseBrowserClient } from "@/lib/supabase";

jest.mock("@/lib/supabase", () => ({
  getSupabaseBrowserClient: jest.fn(),
}));

type StatusCallback = (status: string) => void;
type TableEventCallback = () => void;

function createMockSupabase(options?: {
  ticketsByRole?: Record<string, Array<Record<string, unknown>>>;
}) {
  let currentRole = "OPERATOR_LAPANGAN";
  const fetchCounts: Record<string, number> = {};
  const statusCallbacks: StatusCallback[] = [];
  const tableCallbacks = new Map<string, TableEventCallback>();
  const removedChannels: unknown[] = [];

  const mockChannel: {
    state: string;
    on: jest.Mock;
    subscribe: jest.Mock;
  } = {
    state: "joined",
    on: jest.fn(
      (
        _type: string,
        filter: { table?: string },
        cb: TableEventCallback
      ) => {
        if (filter.table) {
          tableCallbacks.set(filter.table, cb);
        }
        return mockChannel;
      }
    ),
    subscribe: jest.fn((cb: StatusCallback) => {
      statusCallbacks.push(cb);
      cb("SUBSCRIBED");
      return mockChannel;
    }),
  };

  const client = {
    from: jest.fn((table: string) => {
      fetchCounts[table] = (fetchCounts[table] ?? 0) + 1;

      const makeRows = () => {
        if (table === "ews_tickets") {
          if (options?.ticketsByRole) {
            return options.ticketsByRole[currentRole] ?? [];
          }
          return [
            {
              id: "ews-001",
              aset_id: "ast-001",
              judul: "Perbaikan Radar",
              deskripsi: "Kalibrasi ulang",
              tingkat_keparahan: "Sedang",
              status: "Menunggu",
              tanggal_buat: "2026-12-01",
              tanggal_update: "2026-12-01",
              assigned_to: "198208042009121003",
            },
          ];
        }
        if (table === "asets") {
          return [
            {
              id: "ast-001",
              nama: "RIB 01",
              kode: "AST-001",
              nup: "000001",
              kategori: "Kapal",
              status: "Standby",
              lokasi: "Dermaga",
              tanggal_penetapan: "2025-01-01",
              gambar: "",
              kondisi: "Baik",
              penanggung_jawab: "198208042009121003",
              keterangan: "",
            },
          ];
        }
        return [];
      };

      const resolved = { data: makeRows(), error: null, count: 1 };
      const chain: {
        select: jest.Mock;
        order: jest.Mock;
        eq: jest.Mock;
        neq: jest.Mock;
        maybeSingle: jest.Mock;
        insert: jest.Mock;
        then: (
          onFulfilled?: (val: typeof resolved) => unknown,
          onRejected?: (err: unknown) => unknown
        ) => Promise<unknown>;
      } = {
        select: jest.fn(() => chain),
        order: jest.fn(() => Promise.resolve(resolved)),
        eq: jest.fn(() => chain),
        neq: jest.fn(() => chain),
        maybeSingle: jest.fn(() => Promise.resolve({ data: null, error: null })),
        insert: jest.fn(() => Promise.resolve({ error: null })),
        then: (
          onFulfilled?: (val: typeof resolved) => unknown,
          onRejected?: (err: unknown) => unknown
        ) => Promise.resolve(resolved).then(onFulfilled, onRejected),
      };
      return chain;
    }),
    channel: jest.fn(() => mockChannel),
    removeChannel: jest.fn((ch: unknown) => {
      removedChannels.push(ch);
      return Promise.resolve("ok");
    }),
    auth: {
      onAuthStateChange: jest.fn(() => ({
        data: { subscription: { unsubscribe: jest.fn() } },
      })),
    },
  };

  return {
    client,
    fetchCounts,
    setRoleForMock: (r: string) => {
      currentRole = r;
    },
    emitChannelStatus: (status: string) => {
      const latest = statusCallbacks[statusCallbacks.length - 1];
      latest?.(status);
    },
    emitTableChange: (table: string) => {
      tableCallbacks.get(table)?.();
    },
    removedChannels,
  };
}

describe("React Query Smart Caching & RLS Isolation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetQueryClientForTesting();
  });

  afterEach(() => {
    jest.useRealTimers();
    resetQueryClientForTesting();
  });

  it("fetches once on first open, deduplicates concurrent hooks, and skips refetch on remount", async () => {
    const mock = createMockSupabase();
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client);

    function TicketsView() {
      const a = useEwsTickets();
      const b = useTicketsCombined();
      return (
        <div>
          <span data-testid="count-a">{a.data.length}</span>
          <span data-testid="count-b">{b.data.length}</span>
          <span data-testid="loading">{String(a.loading || b.loading)}</span>
        </div>
      );
    }

    const { rerender } = render(
      <QueryProvider role="ADMIN_IT" nip="111">
        <TicketsView />
      </QueryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    expect(screen.getByTestId("count-a")).toHaveTextContent("1");
    expect(screen.getByTestId("count-b")).toHaveTextContent("1");
    // Dua hook berbagi queryKey yang sama → hanya 1 request ke Supabase!
    expect(mock.fetchCounts.ews_tickets).toBe(1);

    // Simulasikan pindah ke halaman lain lalu kembali lagi ke halaman ini
    rerender(
      <QueryProvider role="ADMIN_IT" nip="111">
        <div>Halaman Lain</div>
      </QueryProvider>
    );
    rerender(
      <QueryProvider role="ADMIN_IT" nip="111">
        <TicketsView />
      </QueryProvider>
    );

    // Instan dari cache, 0 fetch tambahan!
    expect(screen.getByTestId("loading")).toHaveTextContent("false");
    expect(screen.getByTestId("count-a")).toHaveTextContent("1");
    expect(mock.fetchCounts.ews_tickets).toBe(1);
  });

  it("selectively invalidates only the changed table (and dependent composite queries)", async () => {
    const mock = createMockSupabase();
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client);

    function MultiTableView() {
      const tickets = useEwsTickets();
      const asets = useAsets();
      return (
        <div>
          <span data-testid="tickets">{tickets.data.length}</span>
          <span data-testid="asets">{asets.data.length}</span>
        </div>
      );
    }

    render(
      <QueryProvider role="PENGELOLA_BMN" nip="222">
        <MultiTableView />
      </QueryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("tickets")).toHaveTextContent("1");
      expect(screen.getByTestId("asets")).toHaveTextContent("1");
    });

    expect(mock.fetchCounts.ews_tickets).toBe(1);
    expect(mock.fetchCounts.asets).toBe(1);

    // Invalidate ews_tickets → hanya ews_tickets yang refetch, asets tetap 1!
    await act(async () => {
      await invalidateTables(["ews_tickets"]);
    });

    expect(mock.fetchCounts.ews_tickets).toBe(2);
    expect(mock.fetchCounts.asets).toBe(1);

    // Invalidate riwayat_aset → ikut memicu refetch asets-with-history
    await act(async () => {
      await invalidateTables(["riwayat_aset"]);
    });

    expect(mock.fetchCounts.asets).toBe(2);
  });

  it("avoids duplicate or missing item during hybrid ticket creation + invalidation", async () => {
    const rows: Array<Record<string, unknown>> = [];
    const client = {
      from: jest.fn((table: string) => {
        if (table !== "ews_tickets") {
          const empty = { data: [], error: null };
          const c: { select: jest.Mock; order: jest.Mock } = {
            select: jest.fn(() => c),
            order: jest.fn(() => Promise.resolve(empty)),
          };
          return c;
        }
        const chain: {
          select: jest.Mock;
          order: jest.Mock;
          insert: jest.Mock;
        } = {
          select: jest.fn((_sel?: string, opts?: { count?: string; head?: boolean }) => {
            if (opts?.head) {
              return Promise.resolve({ count: rows.length, error: null });
            }
            return chain;
          }),
          order: jest.fn(() => Promise.resolve({ data: [...rows], error: null })),
          insert: jest.fn((payload: Record<string, unknown>) => {
            rows.unshift(payload);
            return Promise.resolve({ error: null });
          }),
        };
        return chain;
      }),
      channel: jest.fn(() => ({
        state: "joined",
        on: jest.fn().mockReturnThis(),
        subscribe: jest.fn((cb: StatusCallback) => {
          cb("SUBSCRIBED");
          return { state: "joined" };
        }),
      })),
      removeChannel: jest.fn(() => Promise.resolve("ok")),
      auth: {
        onAuthStateChange: jest.fn(() => ({
          data: { subscription: { unsubscribe: jest.fn() } },
        })),
      },
    };
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(client);

    function CombinedView() {
      const { data, loading } = useTicketsCombined();
      return (
        <div>
          <span data-testid="loading">{String(loading)}</span>
          <span data-testid="len">{data.length}</span>
          <span data-testid="titles">{data.map((d) => d.judul).join(",")}</span>
        </div>
      );
    }

    render(
      <QueryProvider role="PENGELOLA_BMN" nip="222">
        <CombinedView />
      </QueryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });
    expect(screen.getByTestId("len")).toHaveTextContent("0");

    await act(async () => {
      await tambahTiketSupabase({
        asetId: "ast-001",
        judul: "Tiket Baru Sinkron",
        deskripsi: "Uji tanpa duplikat",
        tingkatKeparahan: "Tinggi",
        assignedTo: "198208042009121003",
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId("len")).toHaveTextContent("1");
      expect(screen.getByTestId("titles")).toHaveTextContent("Tiket Baru Sinkron");
    });
  });

  it("isolates queryKey by [role, nip] and clears previous cache on role switch", async () => {
    const mock = createMockSupabase({
      ticketsByRole: {
        OPERATOR_LAPANGAN: [
          {
            id: "ews-op",
            aset_id: "ast-1",
            judul: "Tiket Operator",
            deskripsi: "Milik operator",
            tingkat_keparahan: "Rendah",
            status: "Menunggu",
            tanggal_buat: "2026-12-01",
            tanggal_update: "2026-12-01",
            assigned_to: "111",
          },
        ],
        KAKANSAR: [
          {
            id: "ews-kakansar-1",
            aset_id: "ast-1",
            judul: "Tiket Kakansar A",
            deskripsi: "Semua 1",
            tingkat_keparahan: "Tinggi",
            status: "Menunggu",
            tanggal_buat: "2026-12-02",
            tanggal_update: "2026-12-02",
            assigned_to: "111",
          },
          {
            id: "ews-kakansar-2",
            aset_id: "ast-2",
            judul: "Tiket Kakansar B",
            deskripsi: "Semua 2",
            tingkat_keparahan: "Sedang",
            status: "Diproses",
            tanggal_buat: "2026-12-03",
            tanggal_update: "2026-12-03",
            assigned_to: "222",
          },
        ],
      },
    });
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client);

    function RoleTickets() {
      const { data, loading } = useEwsTickets();
      return (
        <div>
          <span data-testid="loading">{String(loading)}</span>
          <span data-testid="titles">{data.map((d) => d.judul).join("|")}</span>
        </div>
      );
    }

    const { rerender } = render(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="111">
        <RoleTickets />
      </QueryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("titles")).toHaveTextContent("Tiket Operator");
    });

    // Pindah akun/role ke KAKANSAR
    mock.setRoleForMock("KAKANSAR");
    rerender(
      <QueryProvider role="KAKANSAR" nip="333">
        <RoleTickets />
      </QueryProvider>
    );

    // Data operator lama tidak boleh bocor saat role berpindah
    await waitFor(() => {
      expect(screen.getByTestId("titles")).toHaveTextContent(
        "Tiket Kakansar A|Tiket Kakansar B"
      );
    });
    expect(screen.getByTestId("titles")).not.toHaveTextContent("Tiket Operator");

    // Kembali ke OPERATOR_LAPANGAN setelah cache dibersihkan → harus fetch ulang (bukan sisa cache)
    mock.setRoleForMock("OPERATOR_LAPANGAN");
    act(() => {
      clearSessionCache();
    });
    rerender(
      <QueryProvider role="OPERATOR_LAPANGAN" nip="111">
        <RoleTickets />
      </QueryProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId("titles")).toHaveTextContent("Tiket Operator");
    });
    expect(mock.fetchCounts.ews_tickets).toBe(3);
  });

  it("handles Realtime postgres_changes debounce and reconnect recovery", async () => {
    jest.useFakeTimers();
    const mock = createMockSupabase();
    (getSupabaseBrowserClient as jest.Mock).mockReturnValue(mock.client);

    function View() {
      const { data } = useEwsTickets();
      return <span data-testid="count">{data.length}</span>;
    }

    render(
      <QueryProvider role="ADMIN_IT" nip="999">
        <View />
      </QueryProvider>
    );

    await waitFor(() => {
      expect(mock.fetchCounts.ews_tickets).toBe(1);
    });

    // Event Realtime masuk beruntun → di-debounce 300ms menjadi 1 refetch
    act(() => {
      mock.emitTableChange("ews_tickets");
      mock.emitTableChange("ews_tickets");
      jest.advanceTimersByTime(350);
    });

    await waitFor(() => {
      expect(mock.fetchCounts.ews_tickets).toBe(2);
    });

    // Simulasi WebSocket TIMED_OUT → reconnect setelah backoff → pulih (SUBSCRIBED) → resync
    act(() => {
      mock.emitChannelStatus("TIMED_OUT");
      jest.advanceTimersByTime(1100);
    });

    await waitFor(() => {
      expect(mock.fetchCounts.ews_tickets).toBe(3);
    });
  });
});
