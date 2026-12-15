/**
 * Hook untuk badge dinamis di sidebar navigation.
 *
 * Badge dihitung dari data nyata database:
 * - Tiket Maintenance: jumlah tiket berstatus "Menunggu" (masih masuk
 *   antrean, belum dikerjakan PJ).
 * - Berita Acara: jumlah BA status "Diserahkan" atau "Diproses" (menunggu aksi)
 */

import { useMemo } from "react";
import { canAccessTiketMaintenance, navGroupsByRole } from "@/config/navigation";
import type { UserRole } from "@/lib/domain-helpers";
import { useQueryScope } from "./query-provider";
import { useTicketsCombined } from "./ticket-store";
import { useBeritaAcara as useBeritaAcaraSupabase } from "./use-supabase-data";

export interface NavigationBadges {
  /** Badge Tiket Maintenance: tiket berstatus "Menunggu". */
  maintenance: number;
  /** Badge Berita Acara: BA menunggu aksi BMN/KAKANSAR (Diserahkan/Diproses). */
  beritaAcara: number;
}

/**
 * Hitung badge navigation dari data nyata secara selektif:
 * hanya mem-fetch tabel terkait jika role & NIP pengguna memang menampilkan
 * badge tersebut di sidebar (menghindari over-fetch pada login Operator/KAKANSAR/Akuntor).
 */
export function useNavigationBadges(): NavigationBadges {
  const scope = useQueryScope();
  const [rawRole, rawNip] = scope.split(":");
  const role = (rawRole && rawRole !== "anon" ? rawRole : null) as UserRole | null;
  const nip = rawNip && rawNip !== "anon" ? rawNip : null;

  const needMaintenanceBadge = useMemo(() => {
    if (!role || !canAccessTiketMaintenance(nip, role)) return false;
    const groups = navGroupsByRole[role] ?? [];
    return groups.some((g) =>
      g.items.some((item) => item.badgeKey === "maintenance")
    );
  }, [role, nip]);

  const needBeritaAcaraBadge = useMemo(() => {
    if (!role) return false;
    const groups = navGroupsByRole[role] ?? [];
    return groups.some((g) =>
      g.items.some((item) => item.badgeKey === "beritaAcara")
    );
  }, [role]);

  const { data: tickets, loading: ticketLoading } = useTicketsCombined({
    enabled: needMaintenanceBadge,
  });
  const { data: beritaAcara, loading: baLoading } = useBeritaAcaraSupabase({
    enabled: needBeritaAcaraBadge,
  });

  const maintenance = useMemo(() => {
    if (!needMaintenanceBadge || ticketLoading) return 0;
    // Hanya tiket yang masih MASUK ANTREAN (status "Menunggu") yang
    // dihitung — tiket "Diproses" tidak lagi menunggu penugasan.
    return tickets.filter((t) => t.status === "Menunggu").length;
  }, [needMaintenanceBadge, tickets, ticketLoading]);

  const beritaAcaraBadge = useMemo(() => {
    if (!needBeritaAcaraBadge || baLoading) return 0;
    return beritaAcara.filter(
      (ba) => ba.status === "Diserahkan" || ba.status === "Diproses"
    ).length;
  }, [needBeritaAcaraBadge, beritaAcara, baLoading]);

  return useMemo(
    () => ({
      maintenance,
      beritaAcara: beritaAcaraBadge,
    }),
    [maintenance, beritaAcaraBadge]
  );
}
