
-- Drop old unique constraint
ALTER TABLE public.attendance DROP CONSTRAINT IF EXISTS attendance_employee_id_date_key;

-- Add round column with default 1
ALTER TABLE public.attendance ADD COLUMN IF NOT EXISTS round INTEGER NOT NULL DEFAULT 1;

-- Add new unique constraint on employee_id, date, round
ALTER TABLE public.attendance ADD CONSTRAINT attendance_employee_id_date_round_key UNIQUE(employee_id, date, round);
