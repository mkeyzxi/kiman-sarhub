-- ═══════════════════════════════════════════════════════════════════════════
-- OPTIMASI INDEX DATABASE & RLS INITPLAN — dashboard-siap-sar
-- ═══════════════════════════════════════════════════════════════════════════
-- 1. Menambahkan B-tree index pada kolom filter, foreign key, dan sorting
--    yang paling sering dipakai query aplikasi & policy RLS.
-- 2. Membungkus pemanggilan `public.role_jwt()`, `public.nip_jwt()`, dan
--    `public.boleh_tulis_aset()` dalam `(select ...)` agar PostgreSQL
--    mengevaluasi fungsi JWT SEKALI per query (InitPlan caching), bukan per
--    baris (Row-by-Row Evaluation).
-- 3. Logika keamanan SETIAP policy 100% identik dengan `rls-policies.sql`.
--
-- Aman dijalankan ulang (IDEMPOTEN). Jalankan di Supabase SQL Editor.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── BAGIAN A: INDEX PERFORMA ────────────────────────────────────────────────

-- Users (NIP lookup saat login & profil)
create index if not exists idx_users_nip
  on public.users (nip);

-- Riwayat aset (lookup detail aset & histori terbaru)
create index if not exists idx_riwayat_aset_aset_tgl
  on public.riwayat_aset (aset_id, tanggal desc, created_at desc);

create index if not exists idx_riwayat_aset_user_id
  on public.riwayat_aset (user_id);

-- Tiket maintenance / EWS (filter aset, petugas, status & urutan)
create index if not exists idx_ews_tickets_aset_id
  on public.ews_tickets (aset_id);

create index if not exists idx_ews_tickets_assigned_to
  on public.ews_tickets (assigned_to);

create index if not exists idx_ews_tickets_status_created
  on public.ews_tickets (status, created_at desc);

-- Berita acara (filter aset, pengaju, tiket, status & urutan)
create index if not exists idx_berita_acara_aset_id
  on public.berita_acara (aset_id);

create index if not exists idx_berita_acara_pengaju_id
  on public.berita_acara (pengaju_id);

create index if not exists idx_berita_acara_tiket_id
  on public.berita_acara (tiket_id);

create index if not exists idx_berita_acara_status_created
  on public.berita_acara (status, created_at desc);

-- Checklist harian (filter pemeriksa untuk RLS operator, aset, dan tanggal)
create index if not exists idx_checklist_harian_aset_tgl
  on public.checklist_harian (aset_id, tanggal desc);

create index if not exists idx_checklist_harian_pemeriksa_tgl
  on public.checklist_harian (pemeriksa_id, tanggal desc);

create index if not exists idx_checklist_harian_tgl_created
  on public.checklist_harian (tanggal desc, created_at desc);

-- Logbook perjalanan (status aktif & riwayat terbaru)
create index if not exists idx_logbook_tgl_created
  on public.logbook_perjalanan (tanggal desc, created_at desc);

create index if not exists idx_logbook_status
  on public.logbook_perjalanan (status);

-- Activity log (query 500 terbaru & filter user untuk RLS)
create index if not exists idx_activity_log_created_at
  on public.activity_log (created_at desc);

create index if not exists idx_activity_log_tanggal
  on public.activity_log (tanggal desc);

create index if not exists idx_activity_log_user_id
  on public.activity_log (user_id);

-- Notifikasi & Approvals
create index if not exists idx_notifications_dibaca_tgl
  on public.notifications (dibaca, tanggal desc);

create index if not exists idx_approvals_pengajuan_oleh
  on public.approvals (pengajuan_oleh);

-- ─── BAGIAN B: OPTIMASI RLS INITPLAN (LOGIKA IDENTIK rls-policies.sql) ──────

-- Helper functions (konsisten dengan rls-policies.sql)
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

-- users
drop policy if exists users_select_authenticated on public.users;
create policy users_select_authenticated on public.users
  for select to authenticated
  using (true);

drop policy if exists users_update_self on public.users;
create policy users_update_self on public.users
  for update to authenticated
  using (nip = (select public.nip_jwt()))
  with check (nip = (select public.nip_jwt()));

-- asets (status 'Dihapus' hanya dapat dibaca oleh ADMIN_IT)
drop policy if exists asets_select on public.asets;
create policy asets_select on public.asets
  for select to authenticated
  using (
    coalesce(status, '') <> 'Dihapus'
    or (select public.role_jwt()) = 'ADMIN_IT'
  );

drop policy if exists asets_manage_bmn on public.asets;
drop policy if exists asets_insert_bmn on public.asets;
create policy asets_insert_bmn on public.asets
  for insert to authenticated
  with check ((select public.boleh_tulis_aset()));

drop policy if exists asets_update_bmn on public.asets;
create policy asets_update_bmn on public.asets
  for update to authenticated
  using ((select public.boleh_tulis_aset()))
  with check ((select public.boleh_tulis_aset()));

drop policy if exists asets_delete_bmn on public.asets;
create policy asets_delete_bmn on public.asets
  for delete to authenticated
  using ((select public.boleh_tulis_aset()));

-- riwayat_aset
drop policy if exists riwayat_aset_select on public.riwayat_aset;
create policy riwayat_aset_select on public.riwayat_aset
  for select to authenticated using (true);

drop policy if exists riwayat_aset_insert on public.riwayat_aset;
create policy riwayat_aset_insert on public.riwayat_aset
  for insert to authenticated
  with check (
    (select public.boleh_tulis_aset())
    or user_id = (select public.nip_jwt())
    or user_id is null
  );

-- checklist_templates & items
drop policy if exists tmpl_select on public.checklist_templates;
create policy tmpl_select on public.checklist_templates
  for select to authenticated using (true);

drop policy if exists tmpl_manage_admin on public.checklist_templates;
create policy tmpl_manage_admin on public.checklist_templates
  for all to authenticated
  using ((select public.role_jwt()) = 'ADMIN_IT')
  with check ((select public.role_jwt()) = 'ADMIN_IT');

drop policy if exists items_select on public.checklist_items;
create policy items_select on public.checklist_items
  for select to authenticated using (true);

drop policy if exists items_manage_admin on public.checklist_items;
create policy items_manage_admin on public.checklist_items
  for all to authenticated
  using ((select public.role_jwt()) = 'ADMIN_IT')
  with check ((select public.role_jwt()) = 'ADMIN_IT');

-- checklist_harian
-- Catatan: OPERATOR_LAPANGAN dan AKUNTOR dapat melihat SEMUA checklist untuk
-- mode "Lihat Semua" di halaman /operator/checklist — read-only transparansi.
drop policy if exists checklist_select on public.checklist_harian;
create policy checklist_select on public.checklist_harian
  for select to authenticated
  using (
    (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'KAKANSAR', 'OPERATOR_LAPANGAN', 'AKUNTOR')
    or pemeriksa_id = (select public.nip_jwt())
  );

drop policy if exists checklist_insert_self on public.checklist_harian;
create policy checklist_insert_self on public.checklist_harian
  for insert to authenticated
  with check (
    (select public.boleh_tulis_aset())
    or ((select public.role_jwt()) in ('OPERATOR_LAPANGAN', 'AKUNTOR')
        and pemeriksa_id = (select public.nip_jwt()))
  );

drop policy if exists checklist_update_self on public.checklist_harian;
create policy checklist_update_self on public.checklist_harian
  for update to authenticated
  using (
    (select public.boleh_tulis_aset())
    or pemeriksa_id = (select public.nip_jwt())
  )
  with check (
    (select public.boleh_tulis_aset())
    or pemeriksa_id = (select public.nip_jwt())
  );

drop policy if exists checklist_delete_self on public.checklist_harian;
create policy checklist_delete_self on public.checklist_harian
  for delete to authenticated
  using ((select public.boleh_tulis_aset()));

-- logbook_perjalanan
drop policy if exists logbook_select on public.logbook_perjalanan;
create policy logbook_select on public.logbook_perjalanan
  for select to authenticated using (true);

drop policy if exists logbook_write_operator on public.logbook_perjalanan;
create policy logbook_write_operator on public.logbook_perjalanan
  for insert to authenticated
  with check (
    (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'OPERATOR_LAPANGAN', 'KAKANSAR')
  );

drop policy if exists logbook_update_operator on public.logbook_perjalanan;
create policy logbook_update_operator on public.logbook_perjalanan
  for update to authenticated
  using (
    (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'OPERATOR_LAPANGAN', 'KAKANSAR')
  )
  with check (
    (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'OPERATOR_LAPANGAN', 'KAKANSAR')
  );

drop policy if exists logbook_delete_admin on public.logbook_perjalanan;
create policy logbook_delete_admin on public.logbook_perjalanan
  for delete to authenticated
  using ((select public.role_jwt()) = 'ADMIN_IT');

-- ews_tickets
drop policy if exists tickets_select on public.ews_tickets;
create policy tickets_select on public.ews_tickets
  for select to authenticated using (true);

drop policy if exists tickets_insert on public.ews_tickets;
create policy tickets_insert on public.ews_tickets
  for insert to authenticated
  with check (
    (select public.boleh_tulis_aset())
    or ((select public.role_jwt()) = 'OPERATOR_LAPANGAN'
        and assigned_to = (select public.nip_jwt()))
    or assigned_to is null
  );

drop policy if exists tickets_update_bmn on public.ews_tickets;
create policy tickets_update_bmn on public.ews_tickets
  for update to authenticated
  using ((select public.boleh_tulis_aset()) or assigned_to = (select public.nip_jwt()))
  with check ((select public.boleh_tulis_aset()) or assigned_to = (select public.nip_jwt()));

drop policy if exists tickets_delete_bmn on public.ews_tickets;
create policy tickets_delete_bmn on public.ews_tickets
  for delete to authenticated
  using ((select public.boleh_tulis_aset()));

-- berita_acara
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

drop policy if exists ba_insert on public.berita_acara;
create policy ba_insert on public.berita_acara
  for insert to authenticated
  with check (
    (select public.boleh_tulis_aset())
    or coalesce(pengaju_id, '') in ('', (select public.nip_jwt()))
  );

drop policy if exists ba_update on public.berita_acara;
create policy ba_update on public.berita_acara
  for update to authenticated
  using (
    (select public.boleh_tulis_aset())
    or coalesce(pengaju_id, '') in ('', (select public.nip_jwt()))
  )
  with check (
    (select public.boleh_tulis_aset())
    or coalesce(pengaju_id, '') in ('', (select public.nip_jwt()))
  );

drop policy if exists ba_delete on public.berita_acara;
create policy ba_delete on public.berita_acara
  for delete to authenticated
  using ((select public.boleh_tulis_aset()));

-- approvals
drop policy if exists approvals_select on public.approvals;
create policy approvals_select on public.approvals
  for select to authenticated using (true);

drop policy if exists approvals_insert on public.approvals;
create policy approvals_insert on public.approvals
  for insert to authenticated
  with check (
    (select public.boleh_tulis_aset())
    or pengajuan_oleh = (select public.nip_jwt())
    or pengajuan_oleh is null
  );

drop policy if exists approvals_keputusan on public.approvals;
create policy approvals_keputusan on public.approvals
  for update to authenticated
  using (
    (select public.role_jwt()) in ('ADMIN_IT', 'KAKANSAR', 'PENGELOLA_BMN')
  )
  with check (
    (select public.role_jwt()) in ('ADMIN_IT', 'KAKANSAR', 'PENGELOLA_BMN')
  );

-- notifications
drop policy if exists notif_select on public.notifications;
create policy notif_select on public.notifications
  for select to authenticated using (true);

drop policy if exists notif_update on public.notifications;
create policy notif_update on public.notifications
  for update to authenticated
  using (true)
  with check (true);

-- activity_log
drop policy if exists log_select on public.activity_log;
create policy log_select on public.activity_log
  for select to authenticated
  using (
    (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'KAKANSAR')
    or user_id = (select public.nip_jwt())
    or user_id is null
  );

drop policy if exists log_insert on public.activity_log;
create policy log_insert on public.activity_log
  for insert to authenticated with check (true);

-- riwayat_operasi
drop policy if exists riwop_select on public.riwayat_operasi;
create policy riwop_select on public.riwayat_operasi
  for select to authenticated using (true);

drop policy if exists riwop_manage_admin on public.riwayat_operasi;
create policy riwop_manage_admin on public.riwayat_operasi
  for all to authenticated
  using ((select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN'))
  with check ((select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN'));

-- antrean_verifikasi
drop policy if exists antrean_select on public.antrean_verifikasi;
create policy antrean_select on public.antrean_verifikasi
  for select to authenticated using (true);

drop policy if exists antrean_manage on public.antrean_verifikasi;
create policy antrean_manage on public.antrean_verifikasi
  for all to authenticated
  using ((select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN'))
  with check ((select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN'));

-- Verifikasi jumlah index & policy
select tablename, count(*) as jumlah_policy
from pg_policies
where schemaname = 'public'
group by tablename
order by tablename;

