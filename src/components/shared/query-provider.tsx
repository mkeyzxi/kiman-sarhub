"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import {
  buildSessionScope,
  clearSessionCache,
  getQueryClient,
  invalidateTables,
  type TableName,
} from "@/lib/query-client";

/** Tabel yang dipantau via Supabase Realtime (postgres_changes). */
const REALTIME_TABLES: readonly TableName[] = [
  "asets",
  "riwayat_aset",
  "ews_tickets",
  "berita_acara",
  "logbook_perjalanan",
  "checklist_harian",
  "notifications",
  "users",
  "activity_log",
  "checklist_templates",
  "checklist_items",
  "pengisian_bbm",
  "catatan_perbaikan",
  "riwayat_operasi",
];

/** Batas tab tidur sebelum fallback revalidasi dijalankan saat tab aktif lagi (2 menit). */
const SLEEP_REVALIDATE_MS = 2 * 60 * 1000;
/** Debounce pengelompokan event Realtime sebelum invalidate (300 ms). */
const REALTIME_DEBOUNCE_MS = 300;
/** Jeda awal reconnect Realtime jika channel error/timeout. */
const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 30_000;

const QueryScopeContext = createContext<string>("anon:anon");

/**
 * Scope sesi aktif (`role:nip`) untuk prefix seluruh `queryKey`.
 * Jika dipakai di luar `<QueryProvider>` (mis. unit test terisolasi), aman ke `"anon:anon"`.
 */
export function useQueryScope(): string {
  return useContext(QueryScopeContext);
}

/**
 * Sinkronisasi Realtime (postgres_changes) + fallback saat tab tidur > 2 menit
 * atau koneksi kembali online.
 */
function useSupabaseRealtimeSync(queryClient: QueryClient, scope: string): void {
  const hiddenAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    let cancelled = false;
    let activeChannel: ReturnType<
      ReturnType<typeof getSupabaseBrowserClient>["channel"]
    > | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;
    let wasDisconnected = false;
    const pendingTables = new Set<TableName>();

    const flushPendingInvalidations = () => {
      if (pendingTables.size === 0) return;
      const batch = Array.from(pendingTables);
      pendingTables.clear();
      void invalidateTables(batch, queryClient);
    };

    const scheduleTableInvalidation = (table: TableName) => {
      pendingTables.add(table);
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        flushPendingInvalidations();
      }, REALTIME_DEBOUNCE_MS);
    };

    const teardownChannel = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (activeChannel) {
        try {
          const supa = getSupabaseBrowserClient();
          void supa.removeChannel(activeChannel);
        } catch {
          // Abaikan jika klien belum siap saat unmount/test
        }
        activeChannel = null;
      }
    };

    const scheduleReconnect = () => {
      if (cancelled || reconnectTimer) return;
      const delay = Math.min(
        RECONNECT_BASE_MS * 2 ** retryAttempt,
        RECONNECT_MAX_MS
      );
      retryAttempt += 1;
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        if (!cancelled) {
          subscribeChannel();
        }
      }, delay);
    };

    const subscribeChannel = () => {
      if (cancelled) return;
      teardownChannel();

      try {
        const supa = getSupabaseBrowserClient();
        const channelName = `siap-sar-sync-${scope}`;
        const channel = supa.channel(channelName);

        for (const table of REALTIME_TABLES) {
          channel.on(
            "postgres_changes",
            { event: "*", schema: "public", table },
            () => {
              scheduleTableInvalidation(table);
            }
          );
        }

        activeChannel = channel;
        channel.subscribe((status) => {
          // Abaikan event dari channel lama yang sudah di-teardown.
          if (cancelled || activeChannel !== channel) return;
          if (status === "SUBSCRIBED") {
            retryAttempt = 0;
            if (wasDisconnected) {
              wasDisconnected = false;
              // Pulihkan data yang mungkin terlewat saat WebSocket sempat putus.
              void queryClient.invalidateQueries();
            }
          } else if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            wasDisconnected = true;
            scheduleReconnect();
          }
        });
      } catch {
        wasDisconnected = true;
        scheduleReconnect();
      }
    };

    subscribeChannel();

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (document.visibilityState === "visible") {
        const sleptFor =
          hiddenAtRef.current !== null ? Date.now() - hiddenAtRef.current : 0;
        hiddenAtRef.current = null;

        if (sleptFor > SLEEP_REVALIDATE_MS) {
          void queryClient.invalidateQueries();
          // Jika WebSocket sempat mati diam-diam saat tab tidur, pasang ulang.
          const state = (activeChannel as { state?: string } | null)?.state;
          if (!activeChannel || state !== "joined") {
            wasDisconnected = true;
            subscribeChannel();
          }
        }
      }
    };

    const onOnline = () => {
      void queryClient.invalidateQueries();
      wasDisconnected = true;
      subscribeChannel();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("online", onOnline);

    // Bersihkan cache jika sesi Supabase auth logout di tab ini/lain.
    let authSub: { unsubscribe: () => void } | null = null;
    try {
      const supa = getSupabaseBrowserClient();
      const { data } = supa.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          clearSessionCache(queryClient);
        }
      });
      authSub = data.subscription;
    } catch {
      // Abaikan jika Supabase env belum siap
    }

    return () => {
      cancelled = true;
      if (debounceTimer) clearTimeout(debounceTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("online", onOnline);
      authSub?.unsubscribe();
      teardownChannel();
    };
  }, [queryClient, scope]);
}

export function QueryProvider({
  role,
  nip,
  children,
}: {
  role?: string | null;
  nip?: string | null;
  children: ReactNode;
}) {
  const queryClient = useMemo(() => getQueryClient(), []);
  const scope = buildSessionScope(role, nip);
  const prevScopeRef = useRef(scope);

  // Isolasi ketat antar-akun / pergantian role: hapus seluruh cache scope lama
  // tanpa membatalkan query baru milik scope aktif yang baru saja mulai fetch.
  useEffect(() => {
    if (prevScopeRef.current !== scope) {
      prevScopeRef.current = scope;
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[1] !== scope,
      });
    }
  }, [scope, queryClient]);

  useSupabaseRealtimeSync(queryClient, scope);

  return (
    <QueryScopeContext.Provider value={scope}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </QueryScopeContext.Provider>
  );
}
