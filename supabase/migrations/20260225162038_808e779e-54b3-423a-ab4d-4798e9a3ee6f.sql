ALTER TYPE employee_status ADD VALUE IF NOT EXISTS 'pending_biometric';

ALTER TABLE employees ADD COLUMN IF NOT EXISTS biometric_registered boolean DEFAULT false;