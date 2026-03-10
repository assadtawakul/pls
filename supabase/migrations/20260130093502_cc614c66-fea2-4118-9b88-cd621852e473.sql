-- Add termination fields to employees table
ALTER TABLE employees ADD COLUMN IF NOT EXISTS termination_date date;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS termination_reason text;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS termination_type text;
ALTER TABLE employees ADD COLUMN IF NOT EXISTS exit_date date;

-- Update employee_status enum to include 'terminated' and 'resigned'
ALTER TYPE employee_status ADD VALUE IF NOT EXISTS 'terminated';
ALTER TYPE employee_status ADD VALUE IF NOT EXISTS 'resigned';