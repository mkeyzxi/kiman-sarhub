import { QueryClient, type Query } from "@tanstack/react-query";
import type { Database } from "@/types/supabase";

/** Nama tabel public yang terdaftar di skema Supabase. */
export type TableName = keyof Database["public"]["Tables"];

/** Target invalidasi cache (tabel Supabase atau endpoint API admin). */
export type CacheTarget = TableName | "admin_users";

/**
 * Buat instance QueryClient dengan konfigurasi Smart Caching:
 * - In-memory saja (tidak ada persistensi disk/IndexedDB demi keamanan data).
 * - `staleTime: Infinity`: setelah fetch pertama, navigasi antar halaman
 *   memakai cache tanpa fetch ulang, sampai ada mutasi lokal, event Realtime,
 *   atau fallback tab tidur > 2 menit / online kembali.
 * - `refetchOnMount: true`: hanya re-fetch jika query sudah di-invalidate.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: Infinity,
        gcTime: 30 * 60 * 1000,
        refetchOnMount: true,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: 1,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/**
 * Ambil singleton QueryClient di browser (atau instance baru per call di server).
 */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") {
    return createQueryClient();
  }
  if (!browserQueryClient) {
    browserQueryClient = createQueryClient();
  }
  return browserQueryClient;
}

/**
 * Reset singleton QueryClient — khusus untuk unit testing agar cache tidak bocor antar test.
 */
export function resetQueryClientForTesting(): void {
  if (browserQueryClient) {
    browserQueryClient.clear();
  }
  browserQueryClient = undefined;
}

/**
 * Bangun scope isolasi cache berdasarkan role & NIP aktif.
 * Memastikan perpindahan akun/role tidak pernah membaca cache milik role lain.
 */
export function buildSessionScope(
  role?: string | null,
  nip?: string | null
): string {
  const safeRole = role?.trim() || "anon";
  const safeNip = nip?.trim() || "anon";
  return `${safeRole}:${safeNip}`;
}

/** Registry queryKey terpusat agar hook yang berbeda bisa berbagi 1 cache yang sama. */
export const queryKeys = {
  table: (scope: string, table: TableName, variant = "all") =>
    ["supabase", scope, table, variant] as const,
  asets: (scope: string) =>
    ["supabase", scope, "asets-with-history", "all"] as const,
  asetById: (scope: string, id: string) =>
    ["supabase", scope, "aset-detail", id] as const,
  beritaAcaraById: (scope: string, id: string) =>
    ["supabase", scope, "berita-acara-detail", id] as const,
  userProfile: (scope: string, nip: string) =>
    ["supabase", scope, "user-profile", nip] as const,
  templates: (scope: string) =>
    ["supabase", scope, "checklist-templates", "all"] as const,
  adminUsers: (scope: string) =>
    ["api", scope, "admin_users", "all"] as const,
};

/**
 * Pemetaan dependensi antar-tabel: saat satu tabel berubah di DB, query komposit
 * atau turunan yang bergantung padanya ikut di-invalidate.
 */
function expandTargets(targets: readonly CacheTarget[]): Set<string> {
  const expanded = new Set<string>(targets);
  if (targets.includes("asets")) {
    expanded.add("asets-with-history");
    expanded.add("aset-detail");
  }
  if (targets.includes("riwayat_aset")) {
    expanded.add("asets-with-history");
    expanded.add("aset-detail");
  }
  if (
    targets.includes("checklist_templates") ||
    targets.includes("checklist_items")
  ) {
    expanded.add("checklist-templates");
  }
  if (targets.includes("berita_acara")) {
    expanded.add("berita-acara-detail");
  }
  if (targets.includes("users")) {
    expanded.add("admin_users");
    expanded.add("user-profile");
  }
  if (targets.includes("admin_users")) {
    expanded.add("users");
  }
  return expanded;
}

function matchesTargets(query: Query, targetSet: Set<string>): boolean {
  const key = query.queryKey;
  if (!Array.isArray(key) || key.length < 3) return false;
  const namespace = key[0];
  const resource = key[2];
  if (
    (namespace === "supabase" || namespace === "api") &&
    typeof resource === "string"
  ) {
    return targetSet.has(resource);
  }
  return false;
}

/**
 * Tandai cache satu atau beberapa tabel sebagai stale dan tunggu proses
 * refetch query aktif selesai agar UI & hybrid store tetap sinkron.
 */
export async function invalidateTables(
  targets: readonly CacheTarget[],
  client: QueryClient = getQueryClient()
): Promise<void> {
  if (targets.length === 0) return;
  const targetSet = expandTargets(targets);
  await client.invalidateQueries({
    predicate: (query) => matchesTargets(query, targetSet),
  });
}

/** Shortcut invalidasi satu tabel/target. */
export function invalidateTable(
  target: CacheTarget,
  client: QueryClient = getQueryClient()
): Promise<void> {
  return invalidateTables([target], client);
}

const sessionResetCallbacks = new Set<() => void>();

/**
 * Daftarkan callback pembersihan state in-memory (hybrid stores) agar ikut
 * terhapus tuntas setiap kali `clearSessionCache()` dipanggil.
 */
export function registerSessionCacheReset(cb: () => void): () => void {
  sessionResetCallbacks.add(cb);
  return () => {
    sessionResetCallbacks.delete(cb);
  };
}

/**
 * Bersihkan seluruh cache sesi aktif (dipanggil saat logout, akun nonaktif,
 * atau pergantian user/role), termasuk store in-memory lokal.
 */
export function clearSessionCache(
  client: QueryClient = getQueryClient()
): void {
  client.clear();
  sessionResetCallbacks.forEach((cb) => {
    try {
      cb();
    } catch {
      // Jangan gagalkan pembersihan callback lain jika salah satu error
    }
  });
}

