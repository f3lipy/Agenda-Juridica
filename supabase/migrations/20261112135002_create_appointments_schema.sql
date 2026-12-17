/*
# Create appointments and deadlines schema (single-tenant, no auth)

1. New Tables
- `appointments`: General calendar entries covering all commitment types
  - id (uuid PK), title, type (enum: escritorio, audiencia, religioso, saude, exercicio, outro),
    date (date), start_time (time), end_time (time, nullable), location (text, nullable),
    process_number (text, nullable), legal_area (text, nullable), notes (text, nullable),
    created_at, updated_at
- `appointment_attachments`: Files attached to appointments (metadata only - stores name + url)
  - id (uuid PK), appointment_id (FK), file_name, file_url, created_at
- `deadlines`: Legal process deadlines with writing and filing stages
  - id (uuid PK), process_number (text), party_name (text, nullable),
    writing_deadline (date), filing_deadline (date, nullable), status (enum: pendente, em_andamento, concluido, atrasado),
    notes (text, nullable), created_at, updated_at
- `deadline_attachments`: Files attached to deadlines
  - id (uuid PK), deadline_id (FK), file_name, file_url, created_at

2. Security
- Enable RLS on all tables.
- Grant CRUD to anon + authenticated so the anon-key client can operate (no sign-in app).
- Policies use USING(true) / WITH CHECK(true) because data is intentionally shared/single-tenant.

3. Important Notes
- This is a single-user legal agenda app with no authentication.
- All data is shared (one user's calendar).
- Enums enforce valid category values.
*/

CREATE TYPE appointment_type AS ENUM ('escritorio', 'audiencia', 'religioso', 'saude', 'exercicio', 'outro');
CREATE TYPE legal_area AS ENUM ('trabalhista', 'previdenciaria', 'civel', 'criminal', 'empresarial', 'outra');
CREATE TYPE deadline_status AS ENUM ('pendente', 'em_andamento', 'concluido', 'atrasado');

CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type appointment_type NOT NULL DEFAULT 'outro',
  date date NOT NULL,
  start_time time NOT NULL,
  end_time time,
  location text,
  process_number text,
  legal_area legal_area,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON appointments TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_appointments" ON appointments;
CREATE POLICY "anon_select_appointments" ON appointments FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_appointments" ON appointments;
CREATE POLICY "anon_insert_appointments" ON appointments FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_appointments" ON appointments;
CREATE POLICY "anon_update_appointments" ON appointments FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_appointments" ON appointments;
CREATE POLICY "anon_delete_appointments" ON appointments FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS appointment_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id uuid NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE appointment_attachments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON appointment_attachments TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_appt_attachments" ON appointment_attachments;
CREATE POLICY "anon_select_appt_attachments" ON appointment_attachments FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_appt_attachments" ON appointment_attachments;
CREATE POLICY "anon_insert_appt_attachments" ON appointment_attachments FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_appt_attachments" ON appointment_attachments;
CREATE POLICY "anon_update_appt_attachments" ON appointment_attachments FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_appt_attachments" ON appointment_attachments;
CREATE POLICY "anon_delete_appt_attachments" ON appointment_attachments FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS deadlines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  process_number text NOT NULL,
  party_name text,
  writing_deadline date NOT NULL,
  filing_deadline date,
  status deadline_status NOT NULL DEFAULT 'pendente',
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE deadlines ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON deadlines TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_deadlines" ON deadlines;
CREATE POLICY "anon_select_deadlines" ON deadlines FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_deadlines" ON deadlines;
CREATE POLICY "anon_insert_deadlines" ON deadlines FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_deadlines" ON deadlines;
CREATE POLICY "anon_update_deadlines" ON deadlines FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_deadlines" ON deadlines;
CREATE POLICY "anon_delete_deadlines" ON deadlines FOR DELETE
  TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS deadline_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deadline_id uuid NOT NULL REFERENCES deadlines(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE deadline_attachments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT, UPDATE, DELETE ON deadline_attachments TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_dl_attachments" ON deadline_attachments;
CREATE POLICY "anon_select_dl_attachments" ON deadline_attachments FOR SELECT
  TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_dl_attachments" ON deadline_attachments;
CREATE POLICY "anon_insert_dl_attachments" ON deadline_attachments FOR INSERT
  TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_dl_attachments" ON deadline_attachments;
CREATE POLICY "anon_update_dl_attachments" ON deadline_attachments FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_dl_attachments" ON deadline_attachments;
CREATE POLICY "anon_delete_dl_attachments" ON deadline_attachments FOR DELETE
  TO anon, authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_deadlines_filing ON deadlines(filing_deadline);
CREATE INDEX IF NOT EXISTS idx_deadlines_writing ON deadlines(writing_deadline);