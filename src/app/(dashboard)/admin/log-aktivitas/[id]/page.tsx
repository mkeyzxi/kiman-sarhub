import { notFound } from "next/navigation";
import { createSupabaseAdminClient } from "@/lib/supabase-server";
import type { LogAktivitasMapped } from "@/components/shared/supabase-mock-mapper";
import type { UserInfo } from "@/components/shared/use-supabase-data";
import { LogDetailClient } from "./client";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function LogDetailPage({ params }: PageProps) {
  const { id } = await params;

  // Baca log + aktor (user) langsung dari Supabase via admin client
  // (bypass RLS — halaman audit memang perlu akses penuh).
  const supabaseAdmin = createSupabaseAdminClient();

  const { data: logRow } = await supabaseAdmin
    .from("activity_log")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!logRow) {
    notFound();
  }

  const log: LogAktivitasMapped = {
    id: logRow.id,
    userId: logRow.user_id ?? undefined,
    aksi: logRow.aksi,
    target: logRow.target,
    tanggal: logRow.tanggal,
    detail: logRow.detail,
  };

  // Cari aktor berdasarkan NIP bila tersedia.
  let user: UserInfo | null = null;
  if (logRow.user_id) {
    const { data: userRow } = await supabaseAdmin
      .from("users")
      .select("id, nip, nama, email, role, aktif")
      .eq("nip", logRow.user_id)
      .maybeSingle();
    if (userRow) {
      user = userRow as UserInfo;
    }
  }

  return <LogDetailClient log={log} user={user} />;
}
