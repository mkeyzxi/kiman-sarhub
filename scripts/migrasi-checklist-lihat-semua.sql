-- ═══════════════════════════════════════════════════════════════════════════
-- MIGRASI: Perluas visibilitas checklist untuk mode "Lihat Semua"
--
-- Tujuan:
--   Mode "Lihat Semua" di /operator/checklist memungkinkan operator lapangan
--   dan PJ melihat seluruh armada secara transparan (read-only).
--   Policy SELECT diperluas ke semua role, sementara INSERT/UPDATE/DELETE
--   tetap terkunci ketat per pemeriksa_id, PJ aset, atau Admin IT/BMN.
--
-- Jalankan di: Supabase SQL Editor.
-- Idempoten: aman dijalankan berulang.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 0. Helper functions (seluruhnya stable & SECURITY DEFINER) ──────────
create or replace function public.role_jwt() returns text
language sql stable security definer set search_path = public as $$
  select auth.jwt() -> 'app_metadata' ->> 'role';
$$;

create or replace function public.nip_jwt() returns text
language sql stable security definer set search_path = public as $$
  select auth.jwt() -> 'app_metadata' ->> 'nip';
$$;

create or replace function public.signed_in() returns boolean
language sql stable as $$ select (select auth.role()) = 'authenticated'; $$;

create or replace function public.boleh_tulis_aset() returns boolean
language sql stable as $$
  select (select public.signed_in())
    and ((select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN'));
$$;

create or replace function public.aset_pj_saya(p_checklist_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1
      from public.checklist_harian c
      join public.asets a on a.id = c.aset_id
     where c.id = p_checklist_id
       and coalesce(a.penanggung_jawab, '') = public.nip_jwt()
       and public.role_jwt() in ('OPERATOR_LAPANGAN', 'AKUNTOR')
  );
$$;

grant execute on function public.aset_pj_saya(text) to authenticated;

-- ─── 1. RLS SELECT: seluruh role dapat membaca checklist_harian ─────────
-- Untuk mode "Lihat Semua" yang transparan.
-- READ-ONLY: tidak mengizinkan operator mengubah data milik orang lain
-- karena INSERT/UPDATE/DELETE policy tetap terpisah dan ketat.
drop policy if exists checklist_select on public.checklist_harian;
create policy checklist_select on public.checklist_harian
  for select to authenticated
  using (
    (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'KAKANSAR', 'OPERATOR_LAPANGAN', 'AKUNTOR')
    or pemeriksa_id = (select public.nip_jwt())
  );

-- ─── 2. RLS INSERT: operator hanya bisa membuat checklist miliknya ──────
-- (Pemeriksa harus NIP user login, kecuali admin/pengelola)
drop policy if exists checklist_insert_self on public.checklist_harian;
create policy checklist_insert_self on public.checklist_harian
  for insert to authenticated
  with check (
    (select public.boleh_tulis_aset())
    or ((select public.role_jwt()) in ('OPERATOR_LAPANGAN', 'AKUNTOR')
        and pemeriksa_id = (select public.nip_jwt()))
  );

-- ─── 3. RLS UPDATE: pemeriksa pemilik ATAU PJ aset terkait ──────────────
drop policy if exists checklist_update_self on public.checklist_harian;
create policy checklist_update_self on public.checklist_harian
  for update to authenticated
  using (
    (select public.boleh_tulis_aset())
    or pemeriksa_id = (select public.nip_jwt())
    or (select public.aset_pj_saya(id))
  )
  with check (
    (select public.boleh_tulis_aset())
    or pemeriksa_id = (select public.nip_jwt())
    or (select public.aset_pj_saya(id))
  );

-- ─── 4. RLS DELETE: hanya Admin IT / Pengelola BMN ──────────────────────
drop policy if exists checklist_delete_self on public.checklist_harian;
create policy checklist_delete_self on public.checklist_harian
  for delete to authenticated
  using ((select public.boleh_tulis_aset()));

-- ─── 5. RLS SELECT berita_acara: dukung Monitor Alur di mode "Lihat Semua" ──
-- Draf tetap privat milik pengaju/PJ/BMN/Admin. Berita acara yang sudah
-- diajukan (status <> 'Draf') dapat dibaca OPERATOR_LAPANGAN & AKUNTOR
-- secara read-only agar kartu monitor alur kerusakan & status BA akurat.
drop policy if exists ba_select on public.berita_acara;
create policy ba_select on public.berita_acara
  for select to authenticated
  using (
    (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'KAKANSAR')
    or coalesce(pengaju_id, '') in ('', (select public.nip_jwt()))
    or (
      (select public.role_jwt()) in ('OPERATOR_LAPANGAN', 'AKUNTOR')
      and status <> 'Draf'
    )
  );

-- ─── VERIFIKASI (tampil di panel "Results" SQL Editor) ────────────────────
select tablename, cmd, policyname, qual
from pg_policies
where schemaname = 'public' and tablename in ('checklist_harian', 'berita_acara')
order by tablename, cmd, policyname;
