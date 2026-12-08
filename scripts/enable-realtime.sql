-- ============================================================================
-- ENABLE SUPABASE REALTIME — dashboard-siap-sar
-- ============================================================================
-- Mengaktifkan publikasi `supabase_realtime` untuk seluruh tabel operasional
-- agar perubahan data dari user/role lain langsung memicu invalidasi cache
-- secara selektif tanpa polling berulang.
--
-- Cara pakai:
--   Supabase Dashboard → SQL Editor → paste seluruh isi file ini → Run.
--
-- File ini IDEMPOTEN — aman dijalankan ulang berkali-kali.
-- ============================================================================

do $$
declare
  t text;
  tables text[] := array[
    'asets',
    'riwayat_aset',
    'ews_tickets',
    'berita_acara',
    'logbook_perjalanan',
    'checklist_harian',
    'notifications',
    'users',
    'activity_log',
    'checklist_templates',
    'checklist_items',
    'pengisian_bbm',
    'catatan_perbaikan',
    'riwayat_operasi'
  ];
begin
  foreach t in array tables
  loop
    if exists (
      select 1
      from pg_tables
      where schemaname = 'public' and tablename = t
    ) and not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ─── VERIFIKASI (tampil di panel Results SQL Editor) ─────────────────────────
select schemaname, tablename
from pg_publication_tables
where pubname = 'supabase_realtime'
  and schemaname = 'public'
order by tablename;

