/*
# Storage policies for attachments bucket

1. Security Changes
- Add public read/write policies on storage.objects for the 'attachments' bucket
- Allow anon + authenticated to upload, read, and delete files (single-tenant, no auth)
*/

DROP POLICY IF EXISTS "anon_read_attachments" ON storage.objects;
CREATE POLICY "anon_read_attachments" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'attachments');

DROP POLICY IF EXISTS "anon_insert_attachments" ON storage.objects;
CREATE POLICY "anon_insert_attachments" ON storage.objects
  FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'attachments');

DROP POLICY IF EXISTS "anon_update_attachments" ON storage.objects;
CREATE POLICY "anon_update_attachments" ON storage.objects
  FOR UPDATE TO anon, authenticated
  USING (bucket_id = 'attachments') WITH CHECK (bucket_id = 'attachments');

DROP POLICY IF EXISTS "anon_delete_attachments" ON storage.objects;
CREATE POLICY "anon_delete_attachments" ON storage.objects
  FOR DELETE TO anon, authenticated
  USING (bucket_id = 'attachments');