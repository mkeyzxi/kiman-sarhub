-- ============================================================================
-- SETUP PRIVATE STORAGE BUCKET (`siap-sar-media`) — dashboard-siap-sar
-- ============================================================================
-- Membuat bucket PRIVATE untuk menyimpan foto bukti Berita Acara dan media
-- aset agar database PostgreSQL tidak membengkak oleh string Base64.
--
-- Keamanan:
--   - `public = false`: file TIDAK dapat diakses publik tanpa Signed URL.
--   - Hanya pengguna terautentikasi (`authenticated`) yang dapat membaca
--     (membuat Signed URL) dan mengunggah bukti pemeriksaan.
--   - Penghapusan/penimpaan file dibatasi ke pemilik file atau ADMIN_IT /
--     PENGELOLA_BMN.
--
-- Cara pakai:
--   Supabase Dashboard -> SQL Editor -> Paste seluruh isi file ini -> Run.
-- ============================================================================

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'siap-sar-media',
  'siap-sar-media',
  false,
  5242880, -- 5 MB per file
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Policy baca (download / createSignedUrl): hanya pengguna terautentikasi
drop policy if exists siap_sar_media_select on storage.objects;
create policy siap_sar_media_select on storage.objects
  for select to authenticated
  using (bucket_id = 'siap-sar-media');

-- Policy unggah: hanya ADMIN_IT, PENGELOLA_BMN, dan OPERATOR_LAPANGAN terautentikasi,
-- dan wajib di bawah folder UID pengunggah sendiri (`{auth.uid()}/...`) agar user
-- tidak bisa menyelipkan/menimpa file ke folder milik user lain.
drop policy if exists siap_sar_media_insert on storage.objects;
create policy siap_sar_media_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'siap-sar-media'
    and (select public.role_jwt()) in ('ADMIN_IT', 'PENGELOLA_BMN', 'OPERATOR_LAPANGAN')
    and name like (select auth.uid())::text || '/%'
  );

-- Policy ubah & hapus: hanya pemilik unggahan atau ADMIN_IT / PENGELOLA_BMN
drop policy if exists siap_sar_media_update on storage.objects;
create policy siap_sar_media_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'siap-sar-media'
    and ((select public.boleh_tulis_aset()) or owner = (select auth.uid()))
  )
  with check (
    bucket_id = 'siap-sar-media'
    and (
      (select public.boleh_tulis_aset())
      or (
        owner = (select auth.uid())
        and name like (select auth.uid())::text || '/%'
      )
    )
  );

drop policy if exists siap_sar_media_delete on storage.objects;
create policy siap_sar_media_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'siap-sar-media'
    and ((select public.boleh_tulis_aset()) or owner = (select auth.uid()))
  );

