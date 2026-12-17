/*
# Migrate schema to multi-tenant (auth-based, owner-scoped)

1. Modified Tables
- `appointments`: add `user_id` (uuid, NOT NULL, defaults to auth.uid(), references auth.users)
- `appointment_attachments`: add `user_id` (uuid, NOT NULL, defaults to auth.uid(), references auth.users)
- `deadlines`: add `user_id` (uuid, NOT NULL, defaults to auth.uid(), references auth.users)
- `deadline_attachments`: add `user_id` (uuid, NOT NULL, defaults to auth.uid(), references auth.users)

2. Security Changes
- Drop all existing anon/authenticated open policies on all four tables
- Revoke grants from anon role (app now requires sign-in)
- Re-grant CRUD to authenticated only
- Create owner-scoped RLS policies using auth.uid() = user_id for all CRUD verbs
- Storage policies updated: remove anon access, grant authenticated only on attachments bucket

3. Important Notes
- Existing rows get the anna user's id as their user_id (backfilled via UPDATE)
- New inserts automatically set user_id from the authenticated session via DEFAULT auth.uid()
- The frontend no longer needs to pass user_id on inserts
- anon role loses all access — the app requires sign-in to function
*/

-- Backfill: assign existing rows to anna's user id
DO $$
DECLARE
  anna_id uuid;
BEGIN
  SELECT id INTO anna_id FROM auth.users WHERE email = 'anna';
  IF anna_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'user_id') THEN
      ALTER TABLE appointments ADD COLUMN user_id uuid;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointment_attachments' AND column_name = 'user_id') THEN
      ALTER TABLE appointment_attachments ADD COLUMN user_id uuid;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deadlines' AND column_name = 'user_id') THEN
      ALTER TABLE deadlines ADD COLUMN user_id uuid;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'deadline_attachments' AND column_name = 'user_id') THEN
      ALTER TABLE deadline_attachments ADD COLUMN user_id uuid;
    END IF;

    UPDATE appointments SET user_id = anna_id WHERE user_id IS NULL;
    UPDATE appointment_attachments SET user_id = anna_id WHERE user_id IS NULL;
    UPDATE deadlines SET user_id = anna_id WHERE user_id IS NULL;
    UPDATE deadline_attachments SET user_id = anna_id WHERE user_id IS NULL;
  END IF;
END $$;

ALTER TABLE appointments ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE appointments ALTER COLUMN user_id SET DEFAULT auth.uid();
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'appointments_user_id_fkey' AND table_name = 'appointments') THEN
    ALTER TABLE appointments ADD CONSTRAINT appointments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE appointment_attachments ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE appointment_attachments ALTER COLUMN user_id SET DEFAULT auth.uid();
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'appt_attachments_user_id_fkey' AND table_name = 'appointment_attachments') THEN
    ALTER TABLE appointment_attachments ADD CONSTRAINT appt_attachments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE deadlines ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE deadlines ALTER COLUMN user_id SET DEFAULT auth.uid();
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'deadlines_user_id_fkey' AND table_name = 'deadlines') THEN
    ALTER TABLE deadlines ADD CONSTRAINT deadlines_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE deadline_attachments ALTER COLUMN user_id SET NOT NULL;
ALTER TABLE deadline_attachments ALTER COLUMN user_id SET DEFAULT auth.uid();
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'dl_attachments_user_id_fkey' AND table_name = 'deadline_attachments') THEN
    ALTER TABLE deadline_attachments ADD CONSTRAINT dl_attachments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_appointments_user_id ON appointments(user_id);
CREATE INDEX IF NOT EXISTS idx_deadlines_user_id ON deadlines(user_id);
CREATE INDEX IF NOT EXISTS idx_appt_attachments_user_id ON appointment_attachments(user_id);
CREATE INDEX IF NOT EXISTS idx_dl_attachments_user_id ON deadline_attachments(user_id);

REVOKE SELECT, INSERT, UPDATE, DELETE ON appointments FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON appointment_attachments FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON deadlines FROM anon;
REVOKE SELECT, INSERT, UPDATE, DELETE ON deadline_attachments FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON appointments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON appointment_attachments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON deadlines TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON deadline_attachments TO authenticated;

DROP POLICY IF EXISTS "anon_select_appointments" ON appointments;
DROP POLICY IF EXISTS "anon_insert_appointments" ON appointments;
DROP POLICY IF EXISTS "anon_update_appointments" ON appointments;
DROP POLICY IF EXISTS "anon_delete_appointments" ON appointments;

CREATE POLICY "select_own_appointments" ON appointments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_appointments" ON appointments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_appointments" ON appointments
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_appointments" ON appointments
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "anon_select_appt_attachments" ON appointment_attachments;
DROP POLICY IF EXISTS "anon_insert_appt_attachments" ON appointment_attachments;
DROP POLICY IF EXISTS "anon_update_appt_attachments" ON appointment_attachments;
DROP POLICY IF EXISTS "anon_delete_appt_attachments" ON appointment_attachments;

CREATE POLICY "select_own_appt_attachments" ON appointment_attachments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_appt_attachments" ON appointment_attachments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_appt_attachments" ON appointment_attachments
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_appt_attachments" ON appointment_attachments
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "anon_select_deadlines" ON deadlines;
DROP POLICY IF EXISTS "anon_insert_deadlines" ON deadlines;
DROP POLICY IF EXISTS "anon_update_deadlines" ON deadlines;
DROP POLICY IF EXISTS "anon_delete_deadlines" ON deadlines;

CREATE POLICY "select_own_deadlines" ON deadlines
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_deadlines" ON deadlines
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_deadlines" ON deadlines
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_deadlines" ON deadlines
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "anon_select_dl_attachments" ON deadline_attachments;
DROP POLICY IF EXISTS "anon_insert_dl_attachments" ON deadline_attachments;
DROP POLICY IF EXISTS "anon_update_dl_attachments" ON deadline_attachments;
DROP POLICY IF EXISTS "anon_delete_dl_attachments" ON deadline_attachments;

CREATE POLICY "select_own_dl_attachments" ON deadline_attachments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "insert_own_dl_attachments" ON deadline_attachments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "update_own_dl_attachments" ON deadline_attachments
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "delete_own_dl_attachments" ON deadline_attachments
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "anon_read_attachments" ON storage.objects;
DROP POLICY IF EXISTS "anon_insert_attachments" ON storage.objects;
DROP POLICY IF EXISTS "anon_update_attachments" ON storage.objects;
DROP POLICY IF EXISTS "anon_delete_attachments" ON storage.objects;

DROP POLICY IF EXISTS "auth_read_attachments" ON storage.objects;
CREATE POLICY "auth_read_attachments" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'attachments');

DROP POLICY IF EXISTS "auth_insert_attachments" ON storage.objects;
CREATE POLICY "auth_insert_attachments" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'attachments');

DROP POLICY IF EXISTS "auth_update_attachments" ON storage.objects;
CREATE POLICY "auth_update_attachments" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'attachments') WITH CHECK (bucket_id = 'attachments');

DROP POLICY IF EXISTS "auth_delete_attachments" ON storage.objects;
CREATE POLICY "auth_delete_attachments" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'attachments');