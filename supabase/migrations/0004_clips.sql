-- ============================================================
-- Let the panel store short clips (MP4) next to the images.
--
-- cms_files only accepted image types, so a video uploaded in the
-- panel would be turned away. The size limit stays as it is; the
-- app itself keeps clips to 4 MB (lib/clip-limits.ts).
--
-- Only widens what may be stored: safe to apply before or after the
-- deployment, but uploading a video works only once it is applied.
-- ============================================================

alter table public.cms_files drop constraint cms_files_content_type_check;
alter table public.cms_files add constraint cms_files_content_type_check
  check (content_type in ('image/jpeg', 'image/png', 'image/webp', 'image/svg+xml', 'video/mp4'));
